"""Train Futels LM: pretraining on plain text, or chat fine-tuning (SFT) on prepared chat data.

  python scripts/train.py --config configs/tiny-cpu.json --data data/tokens/pretrain --out out/tiny
  python scripts/train.py --config configs/tiny-cpu-sft.json --data data/tokens/chat \
      --init out/tiny --out out/tiny-chat
  python scripts/train.py ... --resume       # continue out/<name> from its last checkpoint
  python scripts/train.py ... --prompts data/sample/eval_prompts.txt   # also write samples at each eval

Chat data is recognised by its mask file; the loss then counts only the assistant's tokens.
"""

from __future__ import annotations

import argparse
import contextlib
import json
import math
import sys
import time
from pathlib import Path

import torch

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from futels_lm import checkpoint  # noqa: E402
from futels_lm.data import TokenData  # noqa: E402
from futels_lm.model import FutelsLM, ModelConfig  # noqa: E402

TRAIN_DEFAULTS = {
    "batch_size": 16,  # sequences per micro-batch
    "grad_accum": 1,  # micro-batches per optimizer step
    "max_steps": 2000,
    "lr": 1e-3,
    "min_lr": 1e-4,
    "warmup_steps": 100,
    "weight_decay": 0.1,
    "beta1": 0.9,
    "beta2": 0.95,
    "grad_clip": 1.0,
    "eval_every": 200,
    "eval_batches": 20,
    "log_every": 20,
    "seed": 1337,
    "compile": False,
}


def lr_at(step: int, cfg: dict) -> float:
    if step < cfg["warmup_steps"]:
        return cfg["lr"] * (step + 1) / cfg["warmup_steps"]
    progress = min(1.0, (step - cfg["warmup_steps"]) / max(1, cfg["max_steps"] - cfg["warmup_steps"]))
    return cfg["min_lr"] + 0.5 * (1 + math.cos(math.pi * progress)) * (cfg["lr"] - cfg["min_lr"])


def make_optimizer(model: torch.nn.Module, cfg: dict, device: str):
    decay = [p for p in model.parameters() if p.requires_grad and p.dim() >= 2]
    no_decay = [p for p in model.parameters() if p.requires_grad and p.dim() < 2]
    groups = [{"params": decay, "weight_decay": cfg["weight_decay"]}, {"params": no_decay, "weight_decay": 0.0}]
    fused = device.startswith("cuda")
    return torch.optim.AdamW(groups, lr=cfg["lr"], betas=(cfg["beta1"], cfg["beta2"]), fused=fused)


@torch.no_grad()
def evaluate(model, data: TokenData, cfg: dict, autocast) -> dict:
    model.eval()
    out = {}
    for split in ("train", "val"):
        total, count = 0.0, 0
        for x, y, m in data.eval_batches(split, cfg["batch_size"], cfg["eval_batches"]):
            with autocast():
                _, loss = model(x, y, loss_mask=m)
            n = int(m.sum()) if m is not None else y.numel()
            total += loss.item() * n
            count += n
        out[f"{split}_loss"] = total / max(1, count)
        out[f"{split}_ppl"] = math.exp(min(20.0, out[f"{split}_loss"]))
    model.train()
    return out


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--config", required=True, help="JSON file with 'model' and 'train' sections")
    ap.add_argument("--data", required=True, help="folder written by scripts/prepare.py")
    ap.add_argument("--out", required=True, help="folder for ckpt.pt, best/, tokenizer.json and log.jsonl")
    ap.add_argument("--init", help="start from this model folder's weights (for fine-tuning)")
    ap.add_argument("--resume", action="store_true", help="continue from --out/ckpt.pt")
    ap.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    ap.add_argument("--max-steps", type=int, help="override train.max_steps")
    ap.add_argument("--time-limit", type=float, help="minutes: save a checkpoint and stop once training has run this "
                    "long, so a machine with a session limit (Kaggle: 12 hours) can --resume later")
    ap.add_argument("--prompts", help="text file, one prompt per line: at every evaluation the model continues "
                    "each one and the results go to samples.jsonl, so you can read how it improves")
    args = ap.parse_args()

    raw = json.loads(Path(args.config).read_text())
    train_cfg = {**TRAIN_DEFAULTS, **raw.get("train", {})}
    if args.max_steps is not None:
        train_cfg["max_steps"] = args.max_steps
    out_dir = Path(args.out)
    data_dir = Path(args.data)
    tokenizer_path = data_dir / "tokenizer.json"
    device = args.device

    torch.manual_seed(train_cfg["seed"])
    if device.startswith("cuda"):
        torch.backends.cuda.matmul.allow_tf32 = True
        torch.backends.cudnn.allow_tf32 = True
    use_bf16 = device.startswith("cuda") and torch.cuda.is_bf16_supported()
    # GPUs without bf16 (T4, V100) use fp16 with loss scaling; fp32 alone would be several times slower.
    use_fp16 = device.startswith("cuda") and not use_bf16
    half = torch.bfloat16 if use_bf16 else torch.float16
    scaler = torch.amp.GradScaler("cuda", enabled=use_fp16)

    def autocast():
        return torch.autocast("cuda", dtype=half) if (use_bf16 or use_fp16) else contextlib.nullcontext()

    start_step = 0
    state = None
    if args.resume:
        model, _, state = checkpoint.load(out_dir, device)
        start_step = state["step"]
        print(f"resuming {out_dir} at step {start_step}")
    elif args.init:
        model, _, init_state = checkpoint.load(args.init, device)
        print(f"fine-tuning from {args.init} (step {init_state['step']})")
        tokenizer_path = Path(args.init) / "tokenizer.json"
    else:
        model = FutelsLM(ModelConfig(**raw["model"])).to(device)

    data = TokenData(data_dir, model.cfg.context_length, device)
    if data.meta["vocab_size"] > model.cfg.vocab_size:
        raise SystemExit(f"data uses {data.meta['vocab_size']} token ids but the model has {model.cfg.vocab_size}")
    if args.init and (Path(args.init) / "data_meta.json").exists():
        init_meta = json.loads((Path(args.init) / "data_meta.json").read_text())
        if init_meta.get("tokenizer_sha256") != data.meta.get("tokenizer_sha256"):
            raise SystemExit("this data was tokenized with a different tokenizer than the --init model; "
                             "run prepare.py with --tokenizer <init model>/tokenizer.json")

    optimizer = make_optimizer(model, train_cfg, device)
    if state is not None and state.get("optimizer"):
        optimizer.load_state_dict(state["optimizer"])
    fwd = torch.compile(model) if train_cfg["compile"] else model

    n_params = model.num_params()
    tokens_per_step = train_cfg["batch_size"] * train_cfg["grad_accum"] * model.cfg.context_length
    print(f"model: {n_params / 1e6:.2f}M parameters | {tokens_per_step} tokens per step | device {device}"
          f"{' (bf16)' if use_bf16 else ' (fp16)' if use_fp16 else ''} | {'chat' if data.is_chat else 'pretraining'} data")

    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "data_meta.json").write_text(json.dumps(data.meta, indent=2))
    log = (out_dir / "log.jsonl").open("a")
    gen = torch.Generator().manual_seed(train_cfg["seed"] + start_step)
    prompts = []
    if args.prompts:
        from futels_lm.tokenizer import FutelsTokenizer, normalize
        sample_tok = FutelsTokenizer(tokenizer_path)
        prompts = [normalize(p.strip()) for p in Path(args.prompts).read_text(encoding="utf-8").splitlines()
                   if p.strip() and not p.startswith("#")]

    def write_samples(done: int) -> None:
        g = torch.random.get_rng_state()
        torch.manual_seed(0)  # the same sampling noise at every evaluation, so samples are comparable
        with open(out_dir / "samples.jsonl", "a", encoding="utf-8") as f:
            for i, p in enumerate(prompts):
                ids = sample_tok.encode(p)
                x = torch.tensor([ids], dtype=torch.long, device=device)
                with autocast():
                    y = model.generate(x, 60, temperature=0.7, top_k=50, top_p=0.95, stop_ids={sample_tok.eot_id})
                text = p + sample_tok.decode(y[0, len(ids):].tolist()).rstrip()
                f.write(json.dumps({"step": done, "prompt": p, "text": text}, ensure_ascii=False) + "\n")
                if i < 2:
                    print(f"  sample: {text[:160]!r}")
        torch.random.set_rng_state(g)
        model.train()
    best_val = state["extra"].get("best_val", float("inf")) if state else float("inf")

    model.train()
    t0 = time.time()
    step = start_step
    for step in range(start_step, train_cfg["max_steps"]):
        lr = lr_at(step, train_cfg)
        for g in optimizer.param_groups:
            g["lr"] = lr
        loss_sum = torch.zeros((), device=device)  # summed on the device: no GPU sync per micro-batch
        for _ in range(train_cfg["grad_accum"]):
            x, y, m = data.get_batch("train", train_cfg["batch_size"], gen)
            with autocast():
                _, loss = fwd(x, y, loss_mask=m)
            scaler.scale(loss / train_cfg["grad_accum"]).backward()
            loss_sum += loss.detach()
        scaler.unscale_(optimizer)
        norm = torch.nn.utils.clip_grad_norm_(model.parameters(), train_cfg["grad_clip"])
        scaler.step(optimizer)  # skips the step if fp16 gradients overflowed
        scaler.update()
        optimizer.zero_grad(set_to_none=True)

        done = step + 1
        if done % train_cfg["log_every"] == 0 or done == start_step + 1:
            dt = time.time() - t0
            tok_s = tokens_per_step * (done - start_step) / max(dt, 1e-9)
            eta = (train_cfg["max_steps"] - done) * dt / max(1, done - start_step)
            row = {"step": done, "loss": loss_sum.item() / train_cfg["grad_accum"], "lr": lr,
                   "grad_norm": float(norm), "tokens_per_sec": round(tok_s), "elapsed_s": round(dt)}
            print(f"step {done:>6} | loss {row['loss']:.4f} | lr {lr:.2e} | {tok_s:,.0f} tok/s | "
                  f"{dt / 60:.0f} min so far, about {eta / 60:.0f} min left")
            log.write(json.dumps(row) + "\n")
            log.flush()
        out_of_time = args.time_limit is not None and time.time() - t0 > args.time_limit * 60
        if done % train_cfg["eval_every"] == 0 or done == train_cfg["max_steps"] or out_of_time:
            ev = evaluate(fwd, data, train_cfg, autocast)
            improved = ev["val_loss"] < best_val
            best_val = min(best_val, ev["val_loss"])
            print(f"eval {done:>6} | train {ev['train_loss']:.4f} | val {ev['val_loss']:.4f} "
                  f"(perplexity {ev['val_ppl']:.1f}){' | new best' if improved else ''}")
            log.write(json.dumps({"step": done, **ev}) + "\n")
            log.flush()
            extra = {"best_val": best_val, "last_eval": ev}
            # ckpt.pt is always the latest state (for --resume); best/ keeps the weights with the
            # lowest held-out loss, which is the model to use once training starts to overfit.
            checkpoint.save(out_dir, model, optimizer, done, train_cfg, tokenizer_path, extra=extra)
            if improved:
                checkpoint.save(out_dir / "best", model, None, done, train_cfg, tokenizer_path, extra=extra)
                (out_dir / "best" / "data_meta.json").write_text(json.dumps(data.meta, indent=2))
            if prompts:
                write_samples(done)
        if out_of_time:
            print(f"time limit of {args.time_limit:g} min reached at step {done}: run again with --resume to continue")
            break
    log.close()
    print(f"done: latest weights in {out_dir}, lowest held-out loss ({best_val:.4f}) in {out_dir / 'best'}")


if __name__ == "__main__":
    main()
