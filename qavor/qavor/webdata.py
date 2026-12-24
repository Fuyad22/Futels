"""Token shards for large training runs, and mixing several of them.

scripts/web_tokens.py writes one folder per source (Bangla web, English web, Bangla Wikipedia...):

  meta.json          what it holds: source, licence, tokenizer hash, token and document counts
  tokenizer.json     the tokenizer used (every source of one run must share it)
  train-00000.bin    uint16 token ids, documents joined by <|endoftext|>; several shards
  val.bin            held-out documents, never trained on

A source may also be split over several such folders (made in parts); TokenSource joins them.

Numpy only (no torch, no jax), so the TPU trainer and the tests can both use it. Batches depend only
on (seed, step): a run that stops and resumes sees exactly the windows it would have seen anyway.
"""

from __future__ import annotations

import json
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

TOKEN_DTYPE = np.uint16


class TokenSource:
    """One source's tokens, from one folder or several: scripts/web_tokens.py can be run in parts (one
    Kaggle notebook per group of files), each part writing its own folder. Give the folders as a list or
    as one comma-separated string. Held-out text comes from the first folder in sorted order."""

    def __init__(self, paths: str | Path | list) -> None:
        if isinstance(paths, (str, Path)):
            paths = [p for p in str(paths).split(",") if p.strip()]
        self.dirs = sorted(Path(p) for p in paths)
        if not self.dirs:
            raise ValueError("no folders given")
        self.dir = self.dirs[0]
        metas = [json.loads((d / "meta.json").read_text()) for d in self.dirs]
        names = {m.get("name", d.name) for m, d in zip(metas, self.dirs)}
        if len(names) > 1:
            raise ValueError(f"{', '.join(map(str, self.dirs))} hold different sources: {sorted(names)}")
        if len({m.get("tokenizer_sha256") for m in metas}) > 1:
            raise ValueError(f"the parts of {names.pop()} were tokenized with different tokenizers")
        seen: set = set()
        for d, m in zip(self.dirs, metas):
            twice = seen & set(m.get("files_done", []))
            if twice:
                raise ValueError(f"{d} repeats files another part already holds: {sorted(twice)}")
            seen |= set(m.get("files_done", []))
        self.name = names.pop()
        self.meta = dict(metas[0])
        if len(metas) > 1:
            for key in ("train_tokens", "train_docs", "train_bytes"):
                self.meta[key] = sum(m.get(key) or 0 for m in metas)
            self.meta["files_done"] = sorted(seen)
            self.meta["parts"] = [{"dir": str(d), **{k: m.get(k) for k in ("train_tokens", "files_done", "complete")}}
                                  for d, m in zip(self.dirs, metas)]
        self.train_paths = [d / f for d, m in zip(self.dirs, metas) for f in m["train_files"]]
        self.train = [np.memmap(p, dtype=TOKEN_DTYPE, mode="r") for p in self.train_paths]
        self.lengths = np.array([len(m) for m in self.train], dtype=np.int64)
        self.val = np.memmap(self.dir / self.meta["val_file"], dtype=TOKEN_DTYPE, mode="r")
        if not self.train or self.lengths.sum() == 0:
            raise ValueError(f"{self.dir}: no training tokens")

    @property
    def train_tokens(self) -> int:
        return int(self.lengths.sum())

    def sample_windows(self, rng: np.random.Generator, n: int, length: int) -> np.ndarray:
        """n random windows of `length` tokens, a shard chosen in proportion to its size."""
        usable = np.maximum(self.lengths - length, 0)
        if usable.sum() == 0:
            raise ValueError(f"{self.dir}: every shard is shorter than {length} tokens")
        shards = rng.choice(len(self.train), size=n, p=usable / usable.sum())
        out = np.empty((n, length), dtype=np.int32)
        for i, s in enumerate(shards):
            start = int(rng.integers(0, usable[s]))
            out[i] = self.train[s][start : start + length]
        return out

    def val_windows(self, n: int, length: int) -> np.ndarray:
        """The first n non-overlapping windows of the held-out tokens (each token is a target once),
        always the same ones, so every evaluation measures the same text."""
        step = length - 1
        n = min(n, (len(self.val) - 1) // step)
        if n <= 0:
            raise ValueError(f"{self.dir}: val.bin is shorter than one window of {length} tokens")
        return np.stack([np.asarray(self.val[i * step : i * step + length], dtype=np.int32) for i in range(n)])

    def val_bytes_per_token(self) -> float | None:
        """UTF-8 bytes of text per token in val.bin, to turn a loss into bits per byte (comparable
        between models with different tokenizers)."""
        b, t = self.meta.get("val_bytes"), self.meta.get("val_tokens")
        return (b / t) if b and t else None


class Mixture:
    """Draws each sequence of a batch from one source, chosen by weight."""

    def __init__(self, sources: dict[str, TokenSource], weights: dict[str, float], seed: int) -> None:
        missing = set(weights) - set(sources)
        if missing:
            raise ValueError(f"mixture names sources that were not given: {sorted(missing)}")
        self.names = [n for n in weights if weights[n] > 0]
        w = np.array([weights[n] for n in self.names], dtype=np.float64)
        self.probs = w / w.sum()
        self.sources = sources
        self.seed = seed
        shas = {s.meta.get("tokenizer_sha256") for s in sources.values()}
        if len(shas) > 1:
            raise ValueError("the sources were tokenized with different tokenizers; re-tokenize them with one")

    def batch(self, step: int, n: int, length: int) -> np.ndarray:
        rng = np.random.default_rng([self.seed, step])
        picks = rng.choice(len(self.names), size=n, p=self.probs)
        out = np.empty((n, length), dtype=np.int32)
        for k, name in enumerate(self.names):
            rows = np.flatnonzero(picks == k)
            if rows.size:
                out[rows] = self.sources[name].sample_windows(rng, rows.size, length)
        return out


def free_memory_bytes() -> int | None:
    """Memory the system can still give out, page cache included (Linux); None where unknown."""
    try:
        for line in Path("/proc/meminfo").read_text().splitlines():
            if line.startswith("MemAvailable:"):
                return int(line.split()[1]) * 1024
    except OSError:
        pass
    return None


def warm_page_cache(paths: list, readers: int = 8, share_of_free_memory: float = 0.6,
                    budget_bytes: int | None = None, log=print) -> threading.Thread | None:
    """Read each file through once in the background, so the system keeps it in memory.

    Training reads short windows at random places in the token files. On Kaggle the inputs sit on a
    network disk where the first read of every part of a file is slow: the first Qavor Mini 2 session
    trained at 16,000 tokens a second at the start and reached its full 108,000 only after about four
    hours, as more of the files had been read once. Reading them straight through, several at a time,
    fills the cache far sooner. Which windows are drawn does not change, only how soon they arrive.

    Give the paths most-used first: files beyond the memory budget (a share of the free memory, or
    budget_bytes) are left out, as reading them would only push the others out again. Returns the
    thread (a daemon, so it never holds up the end of a run), or None when there is nothing to read."""
    if budget_bytes is None:
        free = free_memory_bytes()
        budget_bytes = int(free * share_of_free_memory) if free is not None else 1 << 30
    chosen, left_out, total = [], [], 0
    for p in map(Path, paths):
        size = p.stat().st_size
        if total + size <= budget_bytes:
            chosen.append(p)
            total += size
        else:
            left_out.append(size)
    if left_out:
        log(f"page cache: {len(left_out)} token files ({sum(left_out) / 1e9:.1f} GB) left out, more than the "
            f"memory budget of {budget_bytes / 1e9:.1f} GB", flush=True)
    if not chosen:
        return None

    def read_through(path: Path) -> int:
        buf = bytearray(16 << 20)
        done = 0
        with open(path, "rb", buffering=0) as f:
            while n := f.readinto(buf):
                done += n
        return done

    def run() -> None:
        t0 = time.time()
        try:
            with ThreadPoolExecutor(max_workers=readers) as pool:
                done = sum(pool.map(read_through, chosen))
        except Exception as e:  # only ever a speed-up: training goes on either way
            log(f"page cache: reading the token files stopped ({e!r}); training is unaffected", flush=True)
            return
        took = time.time() - t0
        log(f"page cache: read {len(chosen)} token files ({done / 1e9:.1f} GB) in {took:.0f} s "
            f"({done / 1e6 / max(took, 1e-3):.0f} MB/s)", flush=True)

    log(f"page cache: reading {len(chosen)} token files ({total / 1e9:.1f} GB) once in the background, "
        f"{readers} at a time, so training does not wait for the disk", flush=True)
    thread = threading.Thread(target=run, name="warm-page-cache", daemon=True)
    thread.start()
    return thread
