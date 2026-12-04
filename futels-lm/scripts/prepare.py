"""Turn raw text into token files for training.

Pretraining text (any mix of .txt, .md and .jsonl files with {"text": ...} per line):
  python scripts/prepare.py pretrain --input data/raw --out data/tokens/pretrain --vocab-size 8192

  Trains a new tokenizer on the training documents unless --tokenizer is given.

Chat examples (.jsonl, one {"messages": [{"role": ..., "content": ...}, ...]} per line):
  python scripts/prepare.py chat --input data/sample/chat.jsonl --out data/tokens/chat \
      --tokenizer out/tiny/tokenizer.json
"""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import sys
from collections import Counter
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from futels_lm.data import write_tokens  # noqa: E402
from futels_lm.tokenizer import FutelsTokenizer, read_text_files, train_tokenizer  # noqa: E402

TEXT_SUFFIXES = {".txt", ".md", ".jsonl"}


def find_files(inputs: list[str], suffixes: set[str]) -> list[Path]:
    files: list[Path] = []
    for item in inputs:
        p = Path(item)
        if p.is_dir():
            files.extend(sorted(f for f in p.rglob("*") if f.is_file() and f.suffix in suffixes))
        elif p.is_file():
            files.append(p)
        else:
            raise SystemExit(f"{p} does not exist")
    if not files:
        raise SystemExit(f"no {', '.join(sorted(suffixes))} files found in {inputs}")
    return files


def is_val(text: str, fraction: float) -> bool:
    # Stable split: the same document always lands in the same split, however often we re-run.
    h = int.from_bytes(hashlib.sha256(text.encode("utf-8")).digest()[:8], "big")
    return (h % 10_000) < fraction * 10_000


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def unigram_baseline(train: np.ndarray, val: np.ndarray, vocab: int) -> float:
    """Cross-entropy (nats per token) of val under train's token frequencies with add-one smoothing.
    A trained model has to beat this to have learned anything beyond word counts."""
    counts = np.bincount(train, minlength=vocab).astype(np.float64) + 1.0
    logp = np.log(counts / counts.sum())
    return float(-logp[val].mean())


def cmd_pretrain(args) -> None:
    out = Path(args.out)
    files = find_files(args.input, TEXT_SUFFIXES)
    docs, seen, dupes = [], set(), 0
    for text in read_text_files(files):
        key = hashlib.sha256(text.encode("utf-8")).digest()
        if key in seen:
            dupes += 1
            continue
        seen.add(key)
        docs.append(text)
    train_docs = [d for d in docs if not is_val(d, args.val_fraction)]
    val_docs = [d for d in docs if is_val(d, args.val_fraction)]
    print(f"{len(files)} files, {len(docs)} documents ({dupes} duplicates dropped), "
          f"{sum(map(len, docs)):,} characters")

    out.mkdir(parents=True, exist_ok=True)
    tok_path = out / "tokenizer.json"
    if args.tokenizer:
        shutil.copyfile(args.tokenizer, tok_path)
        tok = FutelsTokenizer(tok_path)
    else:
        # The tokenizer only ever sees training documents.
        tok = train_tokenizer(train_docs or docs, args.vocab_size, tok_path)
        print(f"trained tokenizer: {tok.vocab_size} tokens")

    def stream(ds: list[str]) -> list[int]:
        ids: list[int] = []
        for enc in tok.encode_batch(ds):
            ids.extend(enc)
            ids.append(tok.eot_id)
        return ids

    train_ids, val_ids = stream(train_docs), stream(val_docs)
    split_note = "by document"
    if len(val_ids) < args.min_val_tokens:
        # Too few documents for a document-level split (e.g. one big file): hold out the tail instead.
        all_ids = train_ids + val_ids
        cut = int(len(all_ids) * (1 - args.val_fraction))
        train_ids, val_ids = all_ids[:cut], all_ids[cut:]
        split_note = "last tokens of the stream (too few documents for a document split)"

    write_tokens(out / "train.bin", train_ids)
    write_tokens(out / "val.bin", val_ids)
    chars = sum(map(len, docs))
    meta = {
        "kind": "pretrain",
        "vocab_size": tok.vocab_size,
        "tokenizer_sha256": sha256_file(tok_path),
        "train_tokens": len(train_ids),
        "val_tokens": len(val_ids),
        "val_split": split_note,
        "chars_per_token": round(chars / max(1, len(train_ids) + len(val_ids)), 3),
        "unigram_baseline_val_loss": round(
            unigram_baseline(np.array(train_ids), np.array(val_ids), tok.vocab_size), 4),
        "sources": [str(f) for f in files],
    }
    (out / "meta.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False))
    print(json.dumps({k: v for k, v in meta.items() if k != "sources"}, indent=2))


def cmd_chat(args) -> None:
    out = Path(args.out)
    if not args.tokenizer:
        raise SystemExit("chat data needs --tokenizer (the one the base model was trained with)")
    out.mkdir(parents=True, exist_ok=True)
    tok_path = out / "tokenizer.json"
    shutil.copyfile(args.tokenizer, tok_path)
    tok = FutelsTokenizer(tok_path)

    convs = []
    for f in find_files(args.input, {".jsonl"}):
        for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            if not line.strip():
                continue
            row = json.loads(line)
            msgs = row.get("messages")
            if not msgs or not any(m.get("role") == "assistant" for m in msgs):
                raise SystemExit(f"{f}:{n}: needs a 'messages' list with at least one assistant reply")
            convs.append(msgs)

    splits = {"train": ([], []), "val": ([], [])}
    roles = Counter()
    for msgs in convs:
        ids, mask = tok.chat_ids(msgs)
        split = "val" if is_val(json.dumps(msgs, ensure_ascii=False), args.val_fraction) else "train"
        splits[split][0].extend(ids + [tok.eot_id])
        splits[split][1].extend(mask + [0])
        roles.update(m["role"] for m in msgs)
    if len(splits["val"][0]) < args.min_val_tokens:
        # Tiny chat sets: put any held-out conversations back into train, then repeat a slice of
        # train as val so training runs. The eval is then not held out.
        ids = splits["train"][0] + splits["val"][0]
        mask = splits["train"][1] + splits["val"][1]
        splits["train"] = (ids, mask)
        cut = max(0, len(ids) - max(args.min_val_tokens, int(len(ids) * args.val_fraction)))
        splits["val"] = (ids[cut:], mask[cut:])
        val_note = "copy of the last part of train (too few conversations to hold any out)"
    else:
        val_note = "held-out conversations"

    for split, (ids, mask) in splits.items():
        write_tokens(out / f"{split}.bin", ids)
        np.asarray(mask, dtype=np.uint8).tofile(out / f"{split}.mask.bin")
    meta = {
        "kind": "chat",
        "vocab_size": tok.vocab_size,
        "tokenizer_sha256": sha256_file(tok_path),
        "conversations": len(convs),
        "messages_by_role": dict(roles),
        "train_tokens": len(splits["train"][0]),
        "train_trained_tokens": int(sum(splits["train"][1])),
        "val_tokens": len(splits["val"][0]),
        "val_split": val_note,
    }
    (out / "meta.json").write_text(json.dumps(meta, indent=2))
    print(json.dumps(meta, indent=2))


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ("pretrain", "chat"):
        p = sub.add_parser(name)
        p.add_argument("--input", nargs="+", required=True, help="files or folders")
        p.add_argument("--out", required=True)
        p.add_argument("--tokenizer", help="existing tokenizer.json to use")
        p.add_argument("--val-fraction", type=float, default=0.05 if name == "pretrain" else 0.1)
        p.add_argument("--min-val-tokens", type=int, default=2048)
        if name == "pretrain":
            p.add_argument("--vocab-size", type=int, default=16384)
    args = ap.parse_args()
    {"pretrain": cmd_pretrain, "chat": cmd_chat}[args.cmd](args)


if __name__ == "__main__":
    main()
