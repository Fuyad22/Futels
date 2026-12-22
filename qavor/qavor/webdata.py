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
        self.train = [np.memmap(d / f, dtype=TOKEN_DTYPE, mode="r") for d, m in zip(self.dirs, metas)
                      for f in m["train_files"]]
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
