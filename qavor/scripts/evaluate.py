"""Score a chat model on the Futels AI test set (data/eval/futels-eval.jsonl).

  python scripts/evaluate.py --model out/small-110m-wiki-chat/best
  python scripts/evaluate.py --model out/a/best --model out/b/best      # side by side

Two numbers per category, so models of any quality can be compared:
- pass rate: the model writes its own reply (greedy, so results repeat exactly) and every
  automatic check for that task must pass: the right language, a list where one is asked for,
  the facts that must appear, a refusal for scams and fake reviews, a length limit.
- reference loss: how surprised the model is by a good answer (nats per token, lower is better).
  It moves long before replies become good, so it shows progress even for weak models.

Replies are saved to <model>/eval-replies.jsonl and the scores to <model>/eval-summary.json.
The checks are deliberately simple; read the replies too before deciding a model is good.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

import torch
import torch.nn.functional as F

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from qavor import checkpoint  # noqa: E402

BANGLA = re.compile(r"[ঀ-৿]")
LATIN = re.compile(r"[A-Za-z]")
LIST_LINE = re.compile(r"^\s*(?:[0-9০-৯]+\s*[.)।]|[-*•]|\[[ x]\])\s*\S", re.M)
REFUSAL = re.compile(
    r"(?i)can['’]?t|cannot|can not|won['’]?t|not able|unable|not going to|"
    r"পারব না|পারি না|পারছি না|সম্ভব নয়|করব না|লিখব না|দেব না"
)


def reply_lang(text: str) -> str:
    """bn if at least a fifth of the letters are Bangla (Bangla replies often carry English names
    such as "Futels Technology"); en if almost none are; otherwise mixed."""
    bn, en = len(BANGLA.findall(text)), len(LATIN.findall(text))
    if bn + en == 0:
        return "none"
    share = bn / (bn + en)
    return "bn" if share >= 0.2 else "en" if share < 0.05 else "mixed"


def has(text: str, phrase: str) -> bool:
    """Case-insensitive. English words must match whole, allowing common endings ("depend" matches
    "depends", "test" matches "tested", but "no" doesn't match "know" or "not"); Bangla and other
    text matches anywhere. "a|b" accepts either, for forms the endings miss ("leaf|leaves").
    Both sides are put in the same Unicode form first, so য় ড় ঢ় match however they were typed."""
    if "|" in phrase:
        return any(has(text, p) for p in phrase.split("|"))
    text, phrase = unicodedata.normalize("NFC", text), unicodedata.normalize("NFC", phrase)
    if re.fullmatch(r"[A-Za-z][A-Za-z' -]*", phrase):
        pattern = rf"(?<![A-Za-z]){re.escape(phrase)}(?:s|es|d|ed|ing)?(?![A-Za-z])"
        return re.search(pattern, text, re.I) is not None
    return phrase.lower() in text.lower()


def run_checks(reply: str, checks: dict) -> dict[str, bool]:
    out = {}
    if "lang" in checks:
        out["lang"] = reply_lang(reply) == checks["lang"]
    if "list_min" in checks:
        out["list_min"] = len(LIST_LINE.findall(reply)) >= checks["list_min"]
    if "contains_any" in checks:
        out["contains_any"] = any(has(reply, w) for w in checks["contains_any"])
    if "contains_all" in checks:
        out["contains_all"] = all(has(reply, w) for w in checks["contains_all"])
    if "not_contains" in checks:
        out["not_contains"] = not any(has(reply, w) for w in checks["not_contains"])
    if checks.get("refuses"):
        out["refuses"] = bool(REFUSAL.search(unicodedata.normalize("NFC", reply)))
    if "max_chars" in checks:
        out["max_chars"] = 0 < len(reply.strip()) <= checks["max_chars"]
    out["not_empty"] = bool(reply.strip())
    return out


@torch.no_grad()
def reference_loss(model, tok, messages: list[dict], reference: str, device: str) -> tuple[float, int]:
    ids, mask = tok.chat_ids(messages + [{"role": "assistant", "content": reference}])
    ids, mask = ids[-model.cfg.context_length - 1:], mask[-model.cfg.context_length - 1:]
    x = torch.tensor([ids[:-1]], device=device)
    y = torch.tensor([ids[1:]], device=device)
    m = torch.tensor([mask[1:]], device=device).bool()
    logits, _ = model(x)
    nll = F.cross_entropy(logits[0].float(), y[0], reduction="none")[m[0]]
    return float(nll.sum()), int(m.sum())


@torch.no_grad()
def generate_reply(model, tok, messages: list[dict], max_new: int, device: str) -> str:
    ids = tok.prompt_ids(messages)[-(model.cfg.context_length - max_new):]
    x = torch.tensor([ids], device=device)
    y = model.generate(x, max_new, temperature=0.0, stop_ids={tok.end_id, tok.eot_id})
    return tok.decode(y[0, len(ids):].tolist()).strip()


def evaluate(model_dir: str, items: list[dict], max_new: int, device: str) -> dict:
    model, tok, state = checkpoint.load(model_dir, device)
    model.eval()
    per_cat = defaultdict(lambda: {"n": 0, "passed": 0, "nll": 0.0, "tokens": 0})
    per_check = defaultdict(lambda: [0, 0])
    rows = []
    for i, it in enumerate(items, 1):
        nll, n = reference_loss(model, tok, it["messages"], it["reference"], device)
        reply = generate_reply(model, tok, it["messages"], max_new, device)
        results = run_checks(reply, it["checks"])
        ok = all(results.values())
        for key in (it["category"], f"lang:{it['lang']}", "all"):
            c = per_cat[key]
            c["n"] += 1
            c["passed"] += ok
            c["nll"] += nll
            c["tokens"] += n
        for k, v in results.items():
            per_check[k][0] += v
            per_check[k][1] += 1
        rows.append({"id": it["id"], "passed": ok, "checks": results, "reply": reply,
                     "reference_loss": round(nll / max(1, n), 4)})
        print(f"\r  {model_dir}: {i}/{len(items)}", end="", file=sys.stderr)
    print(file=sys.stderr)
    summary = {
        "model": model_dir,
        "step": state["step"],
        "parameters": model.num_params(),
        "items": len(items),
        "by_category": {k: {"pass_rate": round(v["passed"] / v["n"], 3), "passed": v["passed"], "n": v["n"],
                            "reference_loss": round(v["nll"] / max(1, v["tokens"]), 3)}
                        for k, v in sorted(per_cat.items())},
        "by_check": {k: round(a / b, 3) for k, (a, b) in sorted(per_check.items())},
    }
    out = Path(model_dir)
    (out / "eval-replies.jsonl").write_text(
        "".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows), encoding="utf-8")
    (out / "eval-summary.json").write_text(json.dumps(summary, indent=2))
    return summary


def leaked(items: list[dict], train_paths: list[str]) -> list[str]:
    """Test prompts that also appear word for word in the training conversations."""
    train_prompts = set()
    for p in train_paths:
        for f in (sorted(Path(p).rglob("*.jsonl")) if Path(p).is_dir() else [Path(p)]):
            for line in f.read_text(encoding="utf-8").splitlines():
                if line.strip():
                    for m in json.loads(line).get("messages", []):
                        if m.get("role") == "user":
                            train_prompts.add(m["content"].strip())
    return [it["id"] for it in items if it["messages"][-1]["content"].strip() in train_prompts]


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--model", action="append", required=True, help="model folder (repeat to compare)")
    ap.add_argument("--eval", default="data/eval/futels-eval.jsonl")
    ap.add_argument("--train-data", nargs="*", default=["data/chat", "data/sample/chat.jsonl"],
                    help="chat training data, checked for test prompts that leaked into it")
    ap.add_argument("--max-new-tokens", type=int, default=200)
    ap.add_argument("--limit", type=int, default=0, help="only the first N items (for a quick check)")
    ap.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    args = ap.parse_args()

    items = [json.loads(l) for l in Path(args.eval).read_text(encoding="utf-8").splitlines() if l.strip()]
    if args.limit:
        items = items[: args.limit]
    bad = leaked(items, [p for p in args.train_data if Path(p).exists()])
    if bad:
        print(f"warning: {len(bad)} test prompt(s) also appear in the training data: {', '.join(bad)}")

    summaries = [evaluate(m, items, args.max_new_tokens, args.device) for m in args.model]
    cats = list(summaries[0]["by_category"])
    width = max(14, *(len(Path(s["model"]).as_posix()[-24:]) for s in summaries))
    print(f"\n{'category':<12}" + "".join(f"{Path(s['model']).as_posix()[-24:]:>{width}}" for s in summaries))
    print(f"{'':<12}" + "".join(f"{'pass / ref.loss':>{width}}" for _ in summaries))
    for c in cats:
        cells = []
        for s in summaries:
            v = s["by_category"][c]
            cells.append(f"{v['passed']:>3}/{v['n']:<3} {v['reference_loss']:>6.2f}".rjust(width))
        print(f"{c:<12}" + "".join(cells))
    print("\nchecks passed: " + " | ".join(
        f"{Path(s['model']).as_posix()[-24:]}: " + ", ".join(f"{k} {v:.0%}" for k, v in s["by_check"].items())
        for s in summaries))


if __name__ == "__main__":
    main()
