"""Web-scale training text for the big Qavor runs: download, tokenize, write token shards.

1. Train the tokenizer on a sample of every source (characters, not bytes, set the shares, so Bangla,
   at 3 bytes a letter, still gets most of the vocabulary):
     python scripts/web_tokens.py tokenizer --out tokenizers/qavor-49k/tokenizer.json --vocab-size 49152 \
         --sample bn-web=110 --sample bn-wiki=20 --sample en-web=70        # millions of characters

2. Tokenize a source into a folder for scripts/train_tpu.py (writes as it goes; --max-tokens caps it):
     python scripts/web_tokens.py tokens --source bn-web --tokenizer tokenizers/qavor-49k/tokenizer.json \
         --out data/tokens/bn-web --max-tokens 9e9

Sources (all with licences that allow commercial training; each folder's meta.json records it):
  bn-web   FineWeb-2, Bangla (ben_Beng), Common Crawl filtered and deduplicated by Hugging Face.
           Held-out text: the dataset's own test split.
  en-web   FineWeb-Edu, its 10B-token sample: English web pages rated as educational (one file is
           left out for the English benchmark in scripts/bench_bn.py).
  bn-wiki  Bangla Wikipedia (2023-11-01).
For en-web and bn-wiki a fixed set of documents, chosen by a hash of their text, is held out.
"""

from __future__ import annotations

import argparse
import collections
import hashlib
import json
import multiprocessing as mp
import os
import shutil
import sys
import tempfile
import time
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

SOURCES = {
    "bn-web": {
        "repo": "HuggingFaceFW/fineweb-2",
        "train": "data/ben_Beng/train",
        "val": "data/ben_Beng/test",
        "language": "bn",
        "licence": "ODC-By 1.0 (FineWeb-2 by Hugging Face), subject to Common Crawl's terms of use",
    },
    "en-web": {
        "repo": "HuggingFaceFW/fineweb-edu",
        "train": "sample/10BT",
        "val": None,
        "val_fraction": 0.0005,
        # Never trained on: scripts/bench_bn.py takes its English test documents from this file.
        "exclude": ["sample/10BT/013_00000.parquet"],
        "language": "en",
        "licence": "ODC-By 1.0 (FineWeb-Edu by Hugging Face), subject to Common Crawl's terms of use",
    },
    "bn-wiki": {
        "repo": "wikimedia/wikipedia",
        "train": "20231101.bn",
        "val": None,
        "val_fraction": 0.01,
        "language": "bn",
        "licence": "CC BY-SA 4.0 and GFDL (Wikipedia contributors)",
    },
}
SHARD_TOKENS = 500_000_000  # 1 GB per shard file


def list_parquet(repo: str, folder: str, exclude: list[str] | None = None) -> list[str]:
    from huggingface_hub import HfApi

    files = HfApi().list_repo_files(repo, repo_type="dataset")
    return sorted(f for f in files if f.startswith(folder.rstrip("/") + "/") and f.endswith(".parquet")
                  and f not in (exclude or []))


def held_out(text: str, fraction: float) -> bool:
    h = int.from_bytes(hashlib.sha256(b"qavor-val:" + text.encode("utf-8")).digest()[:8], "big")
    return (h % 1_000_000) < fraction * 1_000_000


def stream_texts(repo: str, path: str, batch_rows: int = 1024):
    """Texts of one parquet file, read a few row groups at a time over HTTP (nothing saved to disk)."""
    import pyarrow.parquet as pq
    from huggingface_hub import HfFileSystem

    with HfFileSystem().open(f"datasets/{repo}/{path}", "rb", block_size=16 * 2**20) as f:
        for batch in pq.ParquetFile(f).iter_batches(batch_size=batch_rows, columns=["text"]):
            for t in batch.column(0).to_pylist():
                if t and t.strip():
                    yield t


def download_texts(repo: str, path: str, tmp: Path, batch_rows: int = 2048):
    """Texts of one parquet file, downloaded first (faster for whole files), deleted afterwards."""
    import pyarrow.parquet as pq
    from huggingface_hub import hf_hub_download

    local = Path(hf_hub_download(repo, path, repo_type="dataset", local_dir=str(tmp)))
    try:
        for batch in pq.ParquetFile(local).iter_batches(batch_size=batch_rows, columns=["text"]):
            for t in batch.column(0).to_pylist():
                if t and t.strip():
                    yield t
    finally:
        local.unlink(missing_ok=True)


# --- tokenizer ---------------------------------------------------------------------------------------

def cmd_tokenizer(args) -> None:
    from qavor.tokenizer import normalize, train_tokenizer

    shares = {}
    for item in args.sample:
        name, _, mchars = item.partition("=")
        if name not in SOURCES:
            raise SystemExit(f"unknown source {name}; known: {', '.join(SOURCES)}")
        shares[name] = int(float(mchars) * 1e6)

    def sample():
        for name, budget in shares.items():
            src = SOURCES[name]
            files = list_parquet(src["repo"], src["train"], src.get("exclude"))
            # Spread the sample over several files so it is not just one crawl's slice.
            picks = files[:: max(1, len(files) // args.files_per_source)][: args.files_per_source]
            per_file, used = budget // len(picks), 0
            for path in picks:
                got = 0
                for t in stream_texts(src["repo"], path):
                    if src.get("val_fraction") and held_out(t, src["val_fraction"]):
                        continue
                    t = normalize(t)
                    yield t
                    got += len(t)
                    if got >= per_file:
                        break
                used += got
                print(f"  {name}: {got / 1e6:.0f}M characters from {path}", flush=True)
            print(f"{name}: {used / 1e6:.0f}M characters in the sample", flush=True)

    t0 = time.time()
    out = Path(args.out)
    tok = train_tokenizer(sample(), args.vocab_size, out)
    sha = hashlib.sha256(out.read_bytes()).hexdigest()
    print(f"tokenizer: {tok.vocab_size} tokens -> {out} (sha256 {sha[:16]}...) in {(time.time() - t0) / 60:.1f} min")


# --- tokens ------------------------------------------------------------------------------------------

_TOK = None


def _init_worker(tokenizer_path: str) -> None:
    global _TOK
    os.environ["TOKENIZERS_PARALLELISM"] = "false"  # one process per core instead
    from tokenizers import Tokenizer

    _TOK = Tokenizer.from_file(tokenizer_path)
    _TOK.encode_special_tokens = True


def _encode(texts: list[str]):
    """-> (uint16 ids with <|endoftext|> after each document, UTF-8 bytes of the texts, documents)."""
    eot = _TOK.token_to_id("<|endoftext|>")
    parts = []
    # encode_batch_fast skips the character offsets: the same ids, about 30% faster.
    encode = getattr(_TOK, "encode_batch_fast", _TOK.encode_batch)
    for enc in encode(texts, add_special_tokens=False):
        parts.append(np.asarray(enc.ids, dtype=np.uint16))
        parts.append(np.array([eot], dtype=np.uint16))
    ids = np.concatenate(parts) if parts else np.zeros(0, np.uint16)
    return ids, sum(len(t.encode("utf-8")) for t in texts), len(texts)


class ShardWriter:
    def __init__(self, out: Path, prefix: str, shard_tokens: int) -> None:
        self.out, self.prefix, self.shard_tokens = out, prefix, shard_tokens
        self.files: list[str] = []
        self.buf = np.empty(shard_tokens, dtype=np.uint16)
        self.n = 0
        self.total = 0

    def add(self, ids: np.ndarray) -> None:
        while ids.size:
            take = min(ids.size, self.shard_tokens - self.n)
            self.buf[self.n : self.n + take] = ids[:take]
            self.n += take
            ids = ids[take:]
            if self.n == self.shard_tokens:
                self.flush()

    def flush(self) -> None:
        if self.n == 0:
            return
        name = f"{self.prefix}-{len(self.files):05d}.bin" if self.prefix != "val" else "val.bin"
        self.buf[: self.n].tofile(self.out / name)
        self.files.append(name)
        self.total += self.n
        self.n = 0


def ordered_map(pool, func, items, window: int):
    """Like pool.imap, but with at most `window` items in flight. pool.imap reads its input as fast as it
    can, and reading text is much faster than tokenizing it, so on a big file it would fill memory."""
    pending: collections.deque = collections.deque()
    for item in items:
        pending.append(pool.apply_async(func, (item,)))
        if len(pending) >= window:
            yield pending.popleft().get()
    while pending:
        yield pending.popleft().get()


def batched(it, n):
    batch = []
    for x in it:
        batch.append(x)
        if len(batch) == n:
            yield batch
            batch = []
    if batch:
        yield batch


def cmd_tokens(args) -> None:
    src = SOURCES[args.source]
    out = Path(args.out)
    if out.exists() and any(out.iterdir()):
        raise SystemExit(f"{out} is not empty")
    out.mkdir(parents=True, exist_ok=True)
    tok_path = Path(args.tokenizer)
    shutil.copyfile(tok_path, out / "tokenizer.json")
    tok_sha = hashlib.sha256(tok_path.read_bytes()).hexdigest()
    from tokenizers import Tokenizer

    vocab_size = Tokenizer.from_file(str(tok_path)).get_vocab_size()
    files = list_parquet(src["repo"], src["train"], src.get("exclude"))
    if args.files:
        lo, _, hi = args.files.partition("-")
        files = files[int(lo) : int(hi or lo) + 1]
    max_tokens = int(float(args.max_tokens)) if args.max_tokens else None
    workers = args.workers or os.cpu_count() or 1
    window = 4 * workers  # batches being tokenized at once (each about 512 documents)
    tmp = Path(tempfile.mkdtemp(prefix="qavor-dl-"))
    t0 = time.time()
    meta = {"name": args.source, "repo": src["repo"], "language": src["language"], "licence": src["licence"],
            "tokenizer_sha256": tok_sha, "vocab_size": vocab_size, "token_dtype": "uint16"}

    def write_meta(**more) -> None:
        meta.update(more)
        (out / "meta.json").write_text(json.dumps(meta, indent=2))

    with mp.Pool(workers, initializer=_init_worker, initargs=(str(tok_path),)) as pool:
        # Held-out text first: the official test split, or a hash-chosen slice set aside below.
        val = ShardWriter(out, "val", SHARD_TOKENS)
        val_bytes = val_docs = 0
        held: list[str] = []
        if src["val"]:
            val_files = list_parquet(src["repo"], src["val"])
            docs = []
            for path in val_files:
                for t in stream_texts(src["repo"], path):
                    docs.append(t)
                    if len(docs) >= args.val_docs:
                        break
                if len(docs) >= args.val_docs:
                    break
            for ids, nbytes, _ in ordered_map(pool, _encode, batched(docs, 256), window):
                val.add(ids)
                val_bytes += nbytes
            val_docs = len(docs)

        train = ShardWriter(out, "train", SHARD_TOKENS)
        train_docs = train_bytes = 0
        done_files = []
        stop = False
        for path in files:
            texts = download_texts(src["repo"], path, tmp) if args.download else stream_texts(src["repo"], path)

            def keep(it):
                for t in it:
                    if src.get("val_fraction") and held_out(t, src["val_fraction"]):
                        if len(held) < args.val_docs:
                            held.append(t)
                        continue
                    yield t

            for ids, nbytes, ndocs in ordered_map(pool, _encode, batched(keep(texts), 512), window):
                train.add(ids)
                train_docs += ndocs
                train_bytes += nbytes
                if max_tokens and train.total + train.n >= max_tokens:
                    stop = True
                    break
            done_files.append(path)
            el = time.time() - t0
            have = train.total + train.n
            print(f"{path}: {have / 1e9:.2f}B tokens so far, {have / el / 1e6:.2f}M tokens/s, "
                  f"{el / 60:.0f} min", flush=True)
            write_meta(train_files=train.files, train_tokens=train.total, files_done=done_files)
            if stop:
                break
        train.flush()
        if held:
            for ids, nbytes, _ in ordered_map(pool, _encode, batched(held, 256), window):
                val.add(ids)
                val_bytes += nbytes
            val_docs = len(held)
        val.flush()
    shutil.rmtree(tmp, ignore_errors=True)
    if not val.files:
        raise SystemExit("no held-out documents were found; raise --val-docs or check the source")
    write_meta(train_files=train.files, train_tokens=train.total, train_docs=train_docs, train_bytes=train_bytes,
               val_file="val.bin", val_tokens=val.total, val_docs=val_docs, val_bytes=val_bytes,
               bytes_per_token_train=round(train_bytes / max(1, train.total), 4),
               files_done=done_files, complete=not stop and len(done_files) == len(files),
               seconds=round(time.time() - t0))
    print(f"{args.source}: {train.total / 1e9:.3f}B training tokens in {len(train.files)} shards, "
          f"{val.total / 1e6:.2f}M held-out tokens ({val_docs} documents), "
          f"{train_bytes / max(1, train.total):.2f} bytes per token -> {out}", flush=True)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    t = sub.add_parser("tokenizer", help="train the tokenizer on a sample of the sources")
    t.add_argument("--out", required=True)
    t.add_argument("--vocab-size", type=int, default=49152)
    t.add_argument("--sample", action="append", required=True, metavar="SOURCE=MILLION_CHARS")
    t.add_argument("--files-per-source", type=int, default=3)
    k = sub.add_parser("tokens", help="tokenize one source into shards")
    k.add_argument("--source", required=True, choices=sorted(SOURCES))
    k.add_argument("--tokenizer", required=True)
    k.add_argument("--out", required=True)
    k.add_argument("--max-tokens", help="stop after this many training tokens (e.g. 9e9)")
    k.add_argument("--files", help="only these parquet files, by position: 0-3")
    k.add_argument("--val-docs", type=int, default=5000, help="held-out documents to keep")
    k.add_argument("--workers", type=int, help="tokenizer processes (default: one per CPU core)")
    k.add_argument("--download", action="store_true",
                   help="download each parquet file before reading it (faster than streaming on a fast link)")
    args = ap.parse_args()
    {"tokenizer": cmd_tokenizer, "tokens": cmd_tokens}[args.cmd](args)


if __name__ == "__main__":
    main()
