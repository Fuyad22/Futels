"""Track B: teach an open chat model (Gemma 4, Qwen3.5, ...) Futels' tasks and Bangla style with LoRA.

The result is that model plus a small adapter. It is never presented as Qavor: it answers that it is
built on the base model (--built-on), and wherever it is offered, its name says so too.

  python scripts/sft_lora.py --base google/gemma-4-E4B-it --out out/futels-ai-lora \\
      --built-on "Google's Gemma 4" --built-on-bn "গুগলের Gemma 4"

Training data:
- our chat examples, data/chat/draft/*.jsonl and data/sample/chat.jsonl, repeated --repeat-ours times
  (there are only a few hundred);
- data/chat-built-on/identity.jsonl with the base model's name filled in. These replace our own
  answers to the same questions, which say "a language model made by Futels Technology";
- human-written examples from Aya (CohereLabs/aya_dataset, Apache 2.0): --aya-bn Bangla and --aya-en
  English ones.
If a prompt from either test (data/eval/futels-eval.jsonl, and the locked data/eval/futels-eval-v2.jsonl)
appears word for word in the training data, the run stops.

The facts sheet (--facts, data/chat-built-on/futels-facts.txt) goes first as the system message, as it will
with every request when the model is in use: on --facts-copies of the copies of every Futels conversation
(identity answers included), and on one copy of a share (--facts-other) of the others, so the model also
sees it beside questions it has nothing to do with. Aya examples never carry it. The other copies go
without it, so the model still answers when no sheet is sent. --facts "" trains as before the sheet.

On a GPU the base model is loaded in 4 bits (QLoRA) unless --no-4bit. Where the GPU has no bfloat16
(the T4) it computes in float16; if the model overflows in float16 (Gemma models can), it computes in
float32 instead: slower, but correct.

Writes into --out: adapter/ (the LoRA weights and the tokenizer, loaded on top of --base; futels.json
says what it is built on), train-log.jsonl (training loss, held-out loss after each epoch) and
data.json (what went into training).
"""

from __future__ import annotations

import argparse
import gc
import hashlib
import inspect
import json
import math
import random
import re
import sys
import time
from collections import Counter
from pathlib import Path

import torch

sys.path.insert(0, str(Path(__file__).resolve().parent))

import hf_chat  # noqa: E402
from hf_loss import HeadlessLoss  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
AYA = "CohereLabs/aya_dataset"
# LoRA goes on the language model's projections; never on vision or audio parts, embeddings or the output.
PROJECTIONS = {"q_proj", "k_proj", "v_proj", "o_proj", "qkv_proj", "gate_proj", "up_proj", "down_proj",
               "gate_up_proj", "in_proj_qkvz", "in_proj_ba", "in_proj_qkv", "in_proj_z", "in_proj_a",
               "in_proj_b", "out_proj"}
SKIP = re.compile(r"vision|visual|audio|multi_modal|mm_projector|embed|lm_head")


def read_jsonl(paths) -> list[dict]:
    out = []
    for p in map(Path, paths):
        for f in (sorted(p.glob("*.jsonl")) if p.is_dir() else [p]):
            out += [json.loads(line) for line in f.read_text(encoding="utf-8").splitlines() if line.strip()]
    return out


def norm(text: str) -> str:
    return " ".join(text.lower().split())


def first_user(conv: dict) -> str:
    return next((m["content"] for m in conv["messages"] if m["role"] == "user"), "")


def aya(lang_code: str, n: int | None, seed: int) -> list[dict]:
    """n human-written Aya examples in one language (all of them if n is None)."""
    import pyarrow.parquet as pq
    from huggingface_hub import hf_hub_download

    t = pq.read_table(hf_hub_download(AYA, "data/train-00000-of-00001.parquet", repo_type="dataset"),
                      columns=["inputs", "targets", "language_code"])
    rows = [{"messages": [{"role": "user", "content": q}, {"role": "assistant", "content": a}],
             "source": f"aya-{lang_code}"}
            for q, a, code in zip(*(t.column(c).to_pylist() for c in ("inputs", "targets", "language_code")))
            if code == lang_code and q and q.strip() and a and len(a.strip()) >= 2]
    random.Random(seed).shuffle(rows)
    return rows if n is None else rows[:n]


def count_arg(value: str) -> int | None:
    return None if value == "all" else int(value)


def pick_dtype(arg: str, device: str) -> torch.dtype:
    if arg != "auto":
        return {"fp16": torch.float16, "bf16": torch.bfloat16, "fp32": torch.float32}[arg]
    if device == "cuda":
        return torch.bfloat16 if torch.cuda.get_device_capability()[0] >= 8 else torch.float16
    return torch.float32


def load_model(base: str, dtype: torch.dtype, four_bit: bool, device: str, device_map: str | None):
    from transformers import AutoModelForCausalLM

    kw = {}
    if four_bit:
        from transformers import BitsAndBytesConfig
        kw["quantization_config"] = BitsAndBytesConfig(
            load_in_4bit=True, bnb_4bit_quant_type="nf4", bnb_4bit_use_double_quant=True,
            bnb_4bit_compute_dtype=dtype)
    if device == "cuda":
        kw["device_map"] = device_map or {"": 0}
    model = AutoModelForCausalLM.from_pretrained(base, dtype=dtype, **kw)
    if device != "cuda":
        model.to(device)
    model.config.use_cache = False
    return model


def lora_targets(model) -> list[str]:
    names = [n for n, _ in model.named_modules() if n.rsplit(".", 1)[-1] in PROJECTIONS and not SKIP.search(n)]
    if not names:
        linear = sorted({n.rsplit(".", 1)[-1] for n, m in model.named_modules() if isinstance(m, torch.nn.Linear)})
        raise SystemExit(f"no projection layers found for LoRA; the model's linear layers are named: {linear}")
    return names


def batch_order(examples: list, size: int, rng: random.Random) -> list[list[int]]:
    """Micro-batches of similar length (less padding), in random order."""
    idx = list(range(len(examples)))
    rng.shuffle(idx)
    groups = []
    for i in range(0, len(idx), size * 16):
        part = sorted(idx[i : i + size * 16], key=lambda j: len(examples[j][0]))
        groups += [part[k : k + size] for k in range(0, len(part), size)]
    rng.shuffle(groups)
    return groups


def collate(examples: list, group: list[int], pad_id: int, token_types: bool) -> dict:
    n = max(len(examples[j][0]) for j in group)
    ids = torch.full((len(group), n), pad_id, dtype=torch.long)
    labels = torch.full((len(group), n), -100, dtype=torch.long)
    mask = torch.zeros((len(group), n), dtype=torch.long)
    for r, j in enumerate(group):
        a, b = examples[j]
        ids[r, : len(a)] = torch.tensor(a)
        labels[r, : len(b)] = torch.tensor(b)
        mask[r, : len(a)] = 1
    out = {"input_ids": ids, "attention_mask": mask, "labels": labels}
    if token_types:  # Gemma's multimodal models want to know which tokens are text (all of them here)
        out["token_type_ids"] = torch.zeros_like(ids)
    return out


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--base", required=True, help="Hugging Face model id or folder of the chat model to start from")
    ap.add_argument("--out", required=True)
    ap.add_argument("--built-on", required=True, help="the base model's name in English answers, e.g. \"Google's Gemma 4\"")
    ap.add_argument("--built-on-bn", required=True, help="the same in Bangla answers, e.g. \"গুগলের Gemma 4\"")
    ap.add_argument("--chat", nargs="*", default=[str(ROOT / "data/chat/draft"), str(ROOT / "data/sample/chat.jsonl")])
    ap.add_argument("--identity", default=str(ROOT / "data/chat-built-on/identity.jsonl"))
    ap.add_argument("--repeat-ours", type=int, default=6, help="times our own examples and the identity answers are used per epoch")
    ap.add_argument("--facts", default=str(ROOT / "data/chat-built-on/futels-facts.txt"),
                    help='facts sheet sent first as the system message ("" for none)')
    ap.add_argument("--facts-copies", type=int, default=3,
                    help="how many of the --repeat-ours copies of each Futels conversation carry the facts sheet")
    ap.add_argument("--facts-other", type=float, default=0.34,
                    help="share of our other conversations that carry it on one of their copies")
    ap.add_argument("--aya-bn", default="all", help="Bangla Aya examples: a number, all, or 0")
    ap.add_argument("--aya-en", default="1500", help="English Aya examples: a number, all, or 0")
    ap.add_argument("--eval", nargs="*", help="the test sets, kept out of training", default=[
        str(ROOT / "data/eval/futels-eval.jsonl"), str(ROOT / "data/eval/futels-eval-v2.jsonl")])
    ap.add_argument("--epochs", type=float, default=1.0, help="passes over the data (a second pass over Aya did not help)")
    ap.add_argument("--max-steps", type=int, help="stop after this many optimizer steps (quick checks)")
    ap.add_argument("--lr", type=float, default=2e-4)
    ap.add_argument("--rank", type=int, default=16)
    ap.add_argument("--alpha", type=int, default=32)
    ap.add_argument("--dropout", type=float, default=0.05)
    ap.add_argument("--max-len", type=int, default=1024, help="longer conversations are left out, not cut")
    ap.add_argument("--batch", type=int, default=4, help="conversations per micro-batch")
    ap.add_argument("--accum", type=int, default=4, help="micro-batches per optimizer step")
    ap.add_argument("--val-fraction", type=float, default=0.03)
    ap.add_argument("--dtype", default="auto", choices=["auto", "fp16", "bf16", "fp32"])
    ap.add_argument("--no-4bit", action="store_true", help="load the base model in 16 bits instead of 4")
    ap.add_argument("--device-map", help='"auto" to spread a model too big for one GPU over several')
    ap.add_argument("--no-checkpointing", action="store_true", help="faster, but needs more GPU memory")
    ap.add_argument("--log-every", type=int, default=10)
    ap.add_argument("--data-only", action="store_true", help="write data.json (what would be trained on) and stop")
    ap.add_argument("--seed", type=int, default=0)
    args = ap.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    rng = random.Random(args.seed)
    torch.manual_seed(args.seed)

    # --- data
    identity = read_jsonl([args.identity])
    for conv in identity:
        for m in conv["messages"]:
            m["content"] = m["content"].replace("{base_bn}", args.built_on_bn).replace("{base}", args.built_on)
        conv["source"] = "identity"
    replaced = {norm(first_user(c)) for c in identity}
    ours_all = read_jsonl(args.chat)
    ours = [dict(c, source="ours") for c in ours_all if norm(first_user(c)) not in replaced]
    pool_aya = []
    for code, n in (("ben", count_arg(args.aya_bn)), ("eng", count_arg(args.aya_en))):
        if n != 0:
            pool_aya += aya(code, n, args.seed)

    test = read_jsonl([p for p in args.eval if Path(p).exists()])
    test_prompts = {norm(m["content"]): it["id"] for it in test for m in it["messages"] if m["role"] == "user"}
    leaks = sorted({test_prompts[norm(m["content"])] for c in identity + ours + pool_aya
                    for m in c["messages"] if m["role"] == "user" and norm(m["content"]) in test_prompts})
    if leaks:
        raise SystemExit(f"test prompts found in the training data (remove them first): {', '.join(leaks)}")

    from transformers import AutoTokenizer
    tok = AutoTokenizer.from_pretrained(args.base)
    end = hf_chat.end_marker(tok)
    pad_id = tok.pad_token_id if tok.pad_token_id is not None else tok.eos_token_id
    facts = hf_chat.facts_text(args.facts, args.built_on, args.built_on_bn) if args.facts else ""
    if args.facts_copies < 0 or not 0 <= args.facts_other <= 1:
        raise SystemExit("--facts-copies must be 0 or more, and --facts-other 0 to 1")
    facts_copies = min(args.facts_copies, args.repeat_ours)
    skipped = Counter()

    def encode1(c: dict, system: str = "") -> tuple[tuple | None, str]:
        enc = hf_chat.encode_chat(tok, hf_chat.with_system(c["messages"], system), end)
        if enc is None:
            return None, "not found in the rendered text"
        if len(enc[0]) > args.max_len:
            return None, f"longer than {args.max_len} tokens"
        return (enc[0], enc[1], c["source"]), ""

    def encode(convs: list[dict]) -> list[tuple[dict, tuple]]:
        done = []
        for c in convs:
            enc, why = encode1(c)
            if enc is None:
                skipped[f"{c['source']}: {why}"] += 1
            else:
                done.append((c, enc))
        return done

    core = encode(identity + ours)
    extra = [enc for _, enc in encode(pool_aya)]
    if skipped and sum(skipped.values()) > 0.05 * (len(identity) + len(ours) + len(pool_aya)) + 5:
        raise SystemExit(f"too many conversations left out: {dict(skipped)}")

    # Which copies carry the facts sheet (see the top of this file). Its own random choice, so the Aya
    # held-out split is the same with the sheet as without it.
    n_facts, with_facts, facts_too_long = [0] * len(core), [None] * len(core), 0
    if facts:
        others = [i for i, (c, _) in enumerate(core) if c.get("category") != "futels"]
        picked = set(random.Random(f"facts-{args.seed}").sample(others, round(args.facts_other * len(others))))
        for i, (c, _) in enumerate(core):
            want = facts_copies if c.get("category") == "futels" else int(i in picked)
            if want:
                enc, _ = encode1(c, facts)
                if enc is None:
                    facts_too_long += 1  # trained on without the sheet
                else:
                    n_facts[i], with_facts[i] = want, enc

    def copies(idx) -> list[tuple]:
        """--repeat-ours copies of these conversations, in passes; conversation i has the sheet on its first n_facts[i]."""
        return [with_facts[i] if k < n_facts[i] else core[i][1] for k in range(args.repeat_ours) for i in idx]

    rng.shuffle(extra)
    if extra:  # held out from Aya, so all of our own few hundred examples are trained on
        n_val = min(max(8, int(args.val_fraction * (len(core) + len(extra)))), max(1, len(extra) // 2))
        trained = list(range(len(core)))
        val, train = extra[:n_val], copies(trained) + extra[n_val:]
    else:
        order = list(range(len(core)))
        rng.shuffle(order)
        n_val = max(2, len(core) // 10)
        trained = order[n_val:]
        val, train = [core[i][1] for i in order[:n_val]], copies(trained)
    sources = Counter(s for *_, s in train)
    train = [(a, b) for a, b, _ in train]
    val = [(a, b) for a, b, _ in val]
    info = {"base": args.base, "built_on": args.built_on, "built_on_bn": args.built_on_bn, "end_marker": end,
            "train_conversations": len(train), "by_source": dict(sources), "held_out": len(val),
            "train_tokens": sum(len(a) for a, _ in train), "learned_tokens": sum(sum(x != -100 for x in b) for _, b in train),
            "our_answers_replaced_by_identity": len(ours_all) - len(ours), "left_out": dict(skipped),
            "facts": {"file": Path(args.facts).name, "sha256": hashlib.sha256(facts.encode("utf-8")).hexdigest()[:12],
                      "tokens": len(tok(facts, add_special_tokens=False)["input_ids"]),
                      "copies_of_futels_conversations": facts_copies, "share_of_others": args.facts_other,
                      "train_conversations": sum(n_facts[i] for i in trained),
                      "futels_conversations": sum(1 for i in trained if core[i][0].get("category") == "futels"),
                      "too_long_with_it": facts_too_long} if facts else None}
    (out / "data.json").write_text(json.dumps(info, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(info, ensure_ascii=False), flush=True)
    if args.data_only:
        return

    # --- model
    device = "cuda" if torch.cuda.is_available() else "cpu"
    dtype = pick_dtype(args.dtype, device)
    four_bit = device == "cuda" and not args.no_4bit
    model = load_model(args.base, dtype, four_bit, device, args.device_map)
    token_types = "token_type_ids" in inspect.signature(model.forward).parameters

    def to_dev(batch: dict) -> dict:  # inputs go where the embeddings are
        where = model.get_input_embeddings().weight.device
        return {k: v.to(where) for k, v in batch.items()}

    def amp():
        return torch.autocast("cuda", dtype=dtype, enabled=device == "cuda" and dtype != torch.float32)

    if dtype == torch.float16 and args.dtype == "auto":
        with HeadlessLoss(model) as probe, torch.no_grad(), amp():
            loss, _, _ = probe.nll(model, to_dev(collate(train, list(range(min(2, len(train)))), pad_id, token_types)))
        if not torch.isfinite(loss):
            print("the model overflows in float16: computing in float32 instead (slower)", flush=True)
            del model
            gc.collect()
            torch.cuda.empty_cache()
            dtype = torch.float32
            model = load_model(args.base, dtype, four_bit, device, args.device_map)

    if not args.no_checkpointing:
        model.gradient_checkpointing_enable(gradient_checkpointing_kwargs={"use_reentrant": False})
    from peft import LoraConfig, get_peft_model
    targets = lora_targets(model)
    model = get_peft_model(model, LoraConfig(r=args.rank, lora_alpha=args.alpha, lora_dropout=args.dropout,
                                             target_modules=targets, bias="none", task_type="CAUSAL_LM"))
    trainable = [p for p in model.parameters() if p.requires_grad]
    for p in trainable:  # LoRA weights in float32, so float16 training can scale their gradients
        p.data = p.data.float()
    n_train = sum(p.numel() for p in trainable)
    print(f"LoRA on {len(targets)} layers ({', '.join(sorted(Counter(t.rsplit('.', 1)[-1] for t in targets)))}): "
          f"{n_train / 1e6:.1f}M trainable parameters | compute {str(dtype).replace('torch.', '')} | "
          f"{'4-bit' if four_bit else '16-bit' if device == 'cuda' else 'float32'} base on {device}", flush=True)

    # --- training: the loss is computed without the full logits (scripts/hf_loss.py)
    hl = HeadlessLoss(model).__enter__()

    def batch_loss(batch: dict) -> tuple[torch.Tensor, int]:
        total_nll, _, learned = hl.nll(model, batch)
        n = int(learned.sum())
        return total_nll / max(1, n), n

    # micro-batches carry over from one epoch to the next, so steps = all micro-batches // accum (rounding
    # each epoch up made a 2-epoch run take 2 steps of a third pass)
    micro_per_epoch = len(batch_order(train, args.batch, random.Random(0)))
    total = args.max_steps or max(1, int(micro_per_epoch * args.epochs) // args.accum)
    warm = max(1, int(0.03 * total))

    def lr_at(step: int) -> float:
        if step < warm:
            return args.lr * (step + 1) / warm
        progress = min(1.0, (step - warm) / max(1, total - warm))
        return args.lr * (0.1 + 0.9 * 0.5 * (1 + math.cos(math.pi * progress)))

    opt = torch.optim.AdamW(trainable, lr=args.lr, weight_decay=0.0)
    scaler = torch.amp.GradScaler("cuda", enabled=device == "cuda" and dtype == torch.float16)
    log = open(out / "train-log.jsonl", "a", encoding="utf-8")

    @torch.no_grad()
    def held_out_loss() -> float:
        model.eval()
        nll = count = 0.0
        for i in range(0, len(val), args.batch):
            batch = to_dev(collate(val, list(range(i, min(i + args.batch, len(val)))), pad_id, token_types))
            with amp():
                total_nll, _, learned = hl.nll(model, batch)
            if torch.isfinite(total_nll):
                nll += float(total_nll)
                count += int(learned.sum())
        model.train()
        return nll / max(1.0, count)

    print(f"{len(train)} conversations, {micro_per_epoch / args.accum:.0f} steps per epoch, {total} steps "
          f"({args.batch} x {args.accum} conversations per step) | held-out loss before training "
          f"{held_out_loss():.4f}", flush=True)
    model.train()
    step = micro = tokens = bad = 0
    losses = []
    t0 = time.time()
    epoch = 0
    while step < total:
        epoch += 1
        for group in batch_order(train, args.batch, rng):
            batch = to_dev(collate(train, group, pad_id, token_types))
            with amp():
                loss, n = batch_loss(batch)
            if n == 0:
                continue
            if not torch.isfinite(loss):
                bad += 1
                if bad > 20:
                    raise SystemExit("the loss keeps overflowing: run again with --dtype fp32")
                continue
            scaler.scale(loss / args.accum).backward()
            losses.append(loss.item())
            tokens += int(batch["attention_mask"].sum())
            micro += 1
            if micro % args.accum:
                continue
            for g in opt.param_groups:
                g["lr"] = lr_at(step)
            scaler.unscale_(opt)
            torch.nn.utils.clip_grad_norm_(trainable, 1.0)
            scaler.step(opt)
            scaler.update()
            opt.zero_grad(set_to_none=True)
            step += 1
            if step % args.log_every == 0 or step == 1 or step == total:
                el = time.time() - t0
                row = {"step": step, "epoch": epoch, "loss": round(sum(losses) / len(losses), 4),
                       "lr": lr_at(step - 1), "tok_s": round(tokens / el), "minutes": round(el / 60, 1)}
                print(f"step {step:5d}/{total} | loss {row['loss']:.4f} | lr {row['lr']:.2e} | "
                      f"{row['tok_s']:,} tok/s | {row['minutes']} min", flush=True)
                log.write(json.dumps(row) + "\n")
                log.flush()
                losses = []
            if step >= total:
                break
        ev = {"epoch": epoch, "step": step, "held_out_loss": round(held_out_loss(), 4), "skipped_batches": bad}
        print(f"after epoch {epoch}: held-out loss {ev['held_out_loss']:.4f}", flush=True)
        log.write(json.dumps(ev) + "\n")
        log.flush()

    hl.__exit__(None, None, None)  # the output layer back in place before saving
    model.save_pretrained(out / "adapter")
    tok.save_pretrained(out / "adapter")
    (out / "adapter" / "futels.json").write_text(json.dumps(
        {**info, "lora": {"rank": args.rank, "alpha": args.alpha, "targets": len(targets)}, "steps": step,
         "minutes": round((time.time() - t0) / 60, 1)}, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"saved the adapter in {out / 'adapter'} ({step} steps, {(time.time() - t0) / 60:.1f} min)", flush=True)


if __name__ == "__main__":
    main()
