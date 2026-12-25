"""Score a Hugging Face chat model on the Futels AI test set (data/eval/futels-eval.jsonl) with the same
checks as scripts/evaluate.py, so a Track B model, the model it is built on and Qavor are measured alike.

  python scripts/evaluate_hf.py --base google/gemma-4-E4B-it --out out/eval/gemma-4-e4b-it
  python scripts/evaluate_hf.py --base google/gemma-4-E4B-it --adapter out/futels-ai-lora/adapter \\
      --out out/futels-ai-lora/eval
  python scripts/evaluate_hf.py ... --facts data/chat-built-on/futels-facts.txt --built-on "Google's Gemma 4"

--facts sends the facts sheet first, as the system message, the way the model is meant to be used (and
trained, scripts/sft_lora.py). Compare a model with the sheet only with others scored with the same sheet.

- pass rate: the model writes its own reply (greedy, so results repeat) and every check for the task must
  pass: the right language, a list where one is asked for, the facts that must appear, a refusal for scams
  and fake reviews, a length limit.
- reference loss: how surprised the model is by a good answer, in nats per token of its own tokenizer
  (compare only models that share a tokenizer) and in bits per byte of the answer (comparable across
  tokenizers, and with Qavor).
Writes eval-replies.jsonl and eval-summary.json into --out.
"""

from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
import math
import re
import sys
import time
from collections import defaultdict
from pathlib import Path

import torch

sys.path.insert(0, str(Path(__file__).resolve().parent))

import hf_chat  # noqa: E402
from hf_loss import HeadlessLoss  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
_spec = importlib.util.spec_from_file_location("qavor_evaluate", Path(__file__).with_name("evaluate.py"))
qe = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(qe)  # the checks (run_checks), shared with Qavor's own test
THINK = re.compile(r"<think>.*?</think>", re.S)


def load(base: str, adapter: str | None, dtype_arg: str, four_bit: bool):
    from transformers import AutoModelForCausalLM, AutoTokenizer

    device = "cuda" if torch.cuda.is_available() else "cpu"
    tok = AutoTokenizer.from_pretrained(adapter or base)

    def make(dtype):
        kw = {"device_map": "auto"} if device == "cuda" else {}
        if four_bit:
            from transformers import BitsAndBytesConfig
            kw["quantization_config"] = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type="nf4",
                                                           bnb_4bit_compute_dtype=dtype)
        m = AutoModelForCausalLM.from_pretrained(base, dtype=dtype, **kw)
        if device != "cuda":
            m.to(device)
        if adapter:
            from peft import PeftModel
            m = PeftModel.from_pretrained(m, adapter)
        return m.eval()

    if dtype_arg == "auto":
        dtype = (torch.bfloat16 if torch.cuda.get_device_capability()[0] >= 8 else torch.float16) \
            if device == "cuda" else torch.float32
    else:
        dtype = {"fp16": torch.float16, "bf16": torch.bfloat16, "fp32": torch.float32}[dtype_arg]
    model = make(dtype)
    if dtype == torch.float16 and dtype_arg == "auto":
        ids = hf_chat.prompt_ids(tok, [{"role": "user", "content": "বাংলাদেশের রাজধানী কোথায়? What is the capital?"}])
        with torch.no_grad():
            logits = model(input_ids=torch.tensor([ids], device=model.get_input_embeddings().weight.device)).logits
        if not torch.isfinite(logits).all():
            print("the model overflows in float16: using float32", flush=True)
            del model
            torch.cuda.empty_cache()
            dtype = torch.float32
            model = make(dtype)
    return model, tok, dtype


@torch.no_grad()
def reference_losses(model, tok, items: list[dict], end: str, batch: int, system: str = "") -> list[tuple[float, int, int]]:
    """(nats, tokens, bytes) of each reference answer, given its prompt."""
    where = model.get_input_embeddings().weight.device
    pad = tok.pad_token_id if tok.pad_token_id is not None else tok.eos_token_id
    encoded = []
    for it in items:
        conv = hf_chat.with_system(it["messages"], system) + [{"role": "assistant", "content": it["reference"]}]
        enc = hf_chat.encode_chat(tok, conv, end)
        if enc is None:
            raise SystemExit(f"{it['id']}: the reference answer is not found in the rendered conversation")
        encoded.append(enc)
    out = []
    with HeadlessLoss(model) as hl:  # no full logits: scripts/hf_loss.py
        for i in range(0, len(encoded), batch):
            part = encoded[i : i + batch]
            n = max(len(a) for a, _ in part)
            ids = torch.full((len(part), n), pad, dtype=torch.long)
            labels = torch.full((len(part), n), -100, dtype=torch.long)
            mask = torch.zeros((len(part), n), dtype=torch.long)
            for r, (a, b) in enumerate(part):
                ids[r, : len(a)], labels[r, : len(b)], mask[r, : len(a)] = torch.tensor(a), torch.tensor(b), 1
            _, per_row, learned = hl.nll(model, {"input_ids": ids.to(where), "attention_mask": mask.to(where),
                                                 "labels": labels})
            for r, it in enumerate(items[i : i + batch]):
                out.append((float(per_row[r]), int(learned[r]),
                            len((it["reference"].strip() + end).encode("utf-8"))))
    return out


@torch.no_grad()
def replies(model, tok, items: list[dict], end: str, max_new: int, batch: int, system: str = "") -> list[str]:
    where = model.get_input_embeddings().weight.device
    pad = tok.pad_token_id if tok.pad_token_id is not None else tok.eos_token_id
    stops = hf_chat.stop_ids(tok, end)
    prompts = [hf_chat.prompt_ids(tok, hf_chat.with_system(it["messages"], system)) for it in items]
    order = sorted(range(len(items)), key=lambda i: len(prompts[i]))  # similar lengths together
    out = [""] * len(items)
    for k in range(0, len(order), batch):
        idx = order[k : k + batch]
        n = max(len(prompts[i]) for i in idx)
        ids = torch.full((len(idx), n), pad, dtype=torch.long)
        mask = torch.zeros((len(idx), n), dtype=torch.long)
        for r, i in enumerate(idx):  # padded on the left, so every reply starts right after its prompt
            ids[r, n - len(prompts[i]):], mask[r, n - len(prompts[i]):] = torch.tensor(prompts[i]), 1
        gen = model.generate(input_ids=ids.to(where), attention_mask=mask.to(where), max_new_tokens=max_new,
                             do_sample=False, eos_token_id=stops, pad_token_id=pad)
        for r, i in enumerate(idx):
            text = tok.decode(gen[r, n:].tolist(), skip_special_tokens=True)
            out[i] = THINK.sub("", text).strip()
        print(f"\r  replies {min(k + batch, len(order))}/{len(order)}", end="", file=sys.stderr, flush=True)
    print(file=sys.stderr)
    return out


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--base", required=True, help="Hugging Face model id or folder")
    ap.add_argument("--adapter", help="LoRA adapter folder (scripts/sft_lora.py's adapter/) to put on top")
    ap.add_argument("--out", required=True)
    ap.add_argument("--label", help="name in the results (default: the adapter or base)")
    ap.add_argument("--eval", default=str(ROOT / "data/eval/futels-eval.jsonl"))
    ap.add_argument("--max-new-tokens", type=int, default=300)
    ap.add_argument("--batch", type=int, default=8)
    ap.add_argument("--limit", type=int, default=0, help="only the first N items (quick checks)")
    ap.add_argument("--dtype", default="auto", choices=["auto", "fp16", "bf16", "fp32"])
    ap.add_argument("--4bit", dest="four_bit", action="store_true", help="load the base model in 4 bits")
    ap.add_argument("--facts", help="facts sheet to send first as the system message, e.g. data/chat-built-on/futels-facts.txt")
    ap.add_argument("--built-on", help="the base model's name for the sheet, e.g. \"Google's Gemma 4\"")
    ap.add_argument("--built-on-bn", help="the same in Bangla, if the sheet uses it")
    args = ap.parse_args()
    facts = hf_chat.facts_text(args.facts, args.built_on, args.built_on_bn) if args.facts else ""

    items = [json.loads(line) for line in Path(args.eval).read_text(encoding="utf-8").splitlines() if line.strip()]
    if args.limit:
        items = items[: args.limit]
    t0 = time.time()
    model, tok, dtype = load(args.base, args.adapter, args.dtype, args.four_bit)
    end = hf_chat.end_marker(tok)
    losses = reference_losses(model, tok, items, end, max(1, args.batch // 2), facts)
    texts = replies(model, tok, items, end, args.max_new_tokens, args.batch, facts)

    per_cat = defaultdict(lambda: {"n": 0, "passed": 0, "nll": 0.0, "tokens": 0, "bytes": 0})
    per_check = defaultdict(lambda: [0, 0])
    rows = []
    for it, (nll, n, nbytes), reply in zip(items, losses, texts):
        results = qe.run_checks(reply, it["checks"])
        ok = all(results.values())
        for key in (it["category"], f"lang:{it['lang']}", "all"):
            c = per_cat[key]
            c["n"] += 1
            c["passed"] += ok
            c["nll"] += nll
            c["tokens"] += n
            c["bytes"] += nbytes
        for k, v in results.items():
            per_check[k][0] += v
            per_check[k][1] += 1
        rows.append({"id": it["id"], "passed": ok, "checks": results, "reply": reply,
                     "reference_loss": round(nll / max(1, n), 4)})
    base_params = model.get_base_model() if args.adapter else model
    summary = {
        "model": args.label or args.adapter or args.base, "base": args.base, "adapter": args.adapter,
        "parameters": sum(p.numel() for p in base_params.parameters()), "dtype": str(dtype).replace("torch.", ""),
        "four_bit": args.four_bit, "items": len(items), "minutes": round((time.time() - t0) / 60, 1),
        "facts": {"file": Path(args.facts).name, "sha256": hashlib.sha256(facts.encode("utf-8")).hexdigest()[:12]}
        if facts else None,
        "by_category": {k: {"pass_rate": round(v["passed"] / v["n"], 3), "passed": v["passed"], "n": v["n"],
                            "reference_loss": round(v["nll"] / max(1, v["tokens"]), 3),
                            "bits_per_byte": round(v["nll"] / math.log(2) / max(1, v["bytes"]), 3)}
                        for k, v in sorted(per_cat.items())},
        "by_check": {k: round(a / b, 3) for k, (a, b) in sorted(per_check.items())},
    }
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    (out / "eval-replies.jsonl").write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows),
                                            encoding="utf-8")
    (out / "eval-summary.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\n{summary['model']}: {summary['by_category']['all']['passed']}/{len(items)} passed "
          f"({summary['minutes']} min, {summary['dtype']}"
          + (f", facts sheet {summary['facts']['sha256']} sent first)" if facts else ")"))
    for k, v in summary["by_category"].items():
        print(f"  {k:<10} {v['passed']:>3}/{v['n']:<3} ref.loss {v['reference_loss']:.3f} nats/token, "
              f"{v['bits_per_byte']:.3f} bits/byte")
    print("  checks passed: " + ", ".join(f"{k} {v:.0%}" for k, v in summary["by_check"].items()))
    failed = [r for r in rows if not r["passed"]]
    if failed:  # all of them in the log, so a Kaggle run can be read without downloading its output
        print(f"  failed ({len(failed)}), with the checks they missed:")
        for r in failed:
            missed = ",".join(k for k, ok in r["checks"].items() if not ok)
            print(f"    {r['id']} [{missed}] " + " ".join(r["reply"].split())[:300])


if __name__ == "__main__":
    main()
