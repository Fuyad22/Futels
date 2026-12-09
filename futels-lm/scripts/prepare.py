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


def sample_hash(text: str) -> float:
    """A stable number in [0, 1) per document, independent of the validation split."""
    h = hashlib.sha256(b"tokenizer-sample:" + text.encode("utf-8")).digest()
    return int.from_bytes(h[:8], "big") / 2**64


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def unigram_baseline(train_counts: np.ndarray, val_counts: np.ndarray) -> float:
    """Cross-entropy (nats per token) of val under train's token frequencies with add-one smoothing.
    A trained model has to beat this to have learned anything beyond word counts."""
    p = (train_counts.astype(np.float64) + 1.0)
    logp = np.log(p / p.sum())
    return float(-(val_counts * logp).sum() / max(1, val_counts.sum()))


def unique_docs(files: list[Path], stats: dict | None = None):
    """Documents from files, exact duplicates dropped. Deterministic, so it can be read twice."""
    seen: set[bytes] = set()
    for text in read_text_files(files):
        key = hashlib.sha256(text.encode("utf-8")).digest()
        if key in seen:
            if stats is not None:
                stats["dupes"] += 1
            continue
        seen.add(key)
        if stats is not None:
            stats["docs"] += 1
            stats["chars"] += len(text)
        yield text


def cmd_pretrain(args) -> None:
    out = Path(args.out)
    files = find_files(args.input, TEXT_SUFFIXES)
    out.mkdir(parents=True, exist_ok=True)
    tok_path = out / "tokenizer.json"
    if args.tokenizer:
        shutil.copyfile(args.tokenizer, tok_path)
        tok = FutelsTokenizer(tok_path)
    else:
        # The tokenizer only ever sees training documents: an even sample of about
        # --tokenizer-chars characters across all files (so every language is represented).
        train_chars = sum(len(d) for d in unique_docs(files) if not is_val(d, args.val_fraction))
        keep = min(1.0, args.tokenizer_chars / max(1, train_chars))

        def tokenizer_text():
            for d in unique_docs(files):
                if not is_val(d, args.val_fraction) and sample_hash(d) < keep:
                    yield d
        tok = train_tokenizer(tokenizer_text(), args.vocab_size, tok_path)
        print(f"trained tokenizer: {tok.vocab_size} tokens")

    if tok.vocab_size > np.iinfo(np.uint16).max:
        raise SystemExit("vocab_size must stay below 65535 (tokens are stored as uint16)")

    # Second pass: encode in batches and append straight to the token files, so memory use stays
    # flat however large the corpus is.
    stats = {"docs": 0, "dupes": 0, "chars": 0}
    counts = {s: np.zeros(tok.vocab_size, dtype=np.int64) for s in ("train", "val")}
    sizes = {"train": 0, "val": 0}
    handles = {s: (out / f"{s}.bin").open("wb") for s in ("train", "val")}
    batch: list[str] = []

    def flush() -> None:
        for text, ids in zip(batch, tok.encode_batch(batch)):
            split = "val" if is_val(text, args.val_fraction) else "train"
            arr = np.asarray(ids + [tok.eot_id], dtype=np.uint16)
            arr.tofile(handles[split])
            counts[split] += np.bincount(arr, minlength=tok.vocab_size)
            sizes[split] += arr.size
        batch.clear()

    for text in unique_docs(files, stats):
        batch.append(text)
        if len(batch) >= 1000:
            flush()
            print(f"\r  {stats['docs']:,} documents, {sizes['train'] + sizes['val']:,} tokens", end="", file=sys.stderr)
    flush()
    print(file=sys.stderr)
    for h in handles.values():
        h.close()
    print(f"{len(files)} files, {stats['docs']:,} documents ({stats['dupes']} duplicates dropped), "
          f"{stats['chars']:,} characters")

    split_note = "by document"
    if sizes["val"] < args.min_val_tokens:
        # Too few documents for a document-level split (e.g. one big file): hold out the tail instead.
        all_ids = np.concatenate([np.fromfile(out / "train.bin", dtype=np.uint16),
                                  np.fromfile(out / "val.bin", dtype=np.uint16)])
        cut = int(all_ids.size * (1 - args.val_fraction))
        write_tokens(out / "train.bin", all_ids[:cut])
        write_tokens(out / "val.bin", all_ids[cut:])
        counts = {"train": np.bincount(all_ids[:cut], minlength=tok.vocab_size),
                  "val": np.bincount(all_ids[cut:], minlength=tok.vocab_size)}
        sizes = {"train": cut, "val": all_ids.size - cut}
        split_note = "last tokens of the stream (too few documents for a document split)"

    meta = {
        "kind": "pretrain",
        "vocab_size": tok.vocab_size,
        "tokenizer_sha256": sha256_file(tok_path),
        "train_tokens": sizes["train"],
        "val_tokens": sizes["val"],
        "val_split": split_note,
        "documents": stats["docs"],
        "characters": stats["chars"],
        "chars_per_token": round(stats["chars"] / max(1, sizes["train"] + sizes["val"]), 3),
        "unigram_baseline_val_loss": round(unigram_baseline(counts["train"], counts["val"]), 4),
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
    skipped = 0
    for f in find_files(args.input, {".jsonl"}):
        for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            if not line.strip():
                continue
            row = json.loads(line)
            if args.reviewed_only and not row.get("reviewed"):
                skipped += 1
                continue
            msgs = row.get("messages")
            if not msgs or not any(m.get("role") == "assistant" for m in msgs):
                raise SystemExit(f"{f}:{n}: needs a 'messages' list with at least one assistant reply")
            convs.append(msgs)

    if skipped:
        print(f"skipped {skipped} conversations not marked \"reviewed\": true")
    if not convs:
        raise SystemExit("no conversations to prepare")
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
        if name == "chat":
            p.add_argument("--reviewed-only", action="store_true",
                           help='use only conversations marked "reviewed": true (see scripts/chat_data.py)')
        if name == "pretrain":
            p.add_argument("--vocab-size", type=int, default=16384)
            p.add_argument("--tokenizer-chars", type=int, default=100_000_000,
                           help="train the tokenizer on at most this many characters of text")
    args = ap.parse_args()
    {"pretrain": cmd_pretrain, "chat": cmd_chat}[args.cmd](args)


if __name__ == "__main__":
    main()
