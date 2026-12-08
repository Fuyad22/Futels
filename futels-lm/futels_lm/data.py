"""Token files and batches.

prepare.py writes each split as a flat file of uint16 token ids (`<split>.bin`), documents joined
by <|endoftext|>. Chat data also gets `<split>.mask.bin` (uint8): 1 where the model is trained to
write the token, 0 for system/user text.
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import torch

TOKEN_DTYPE = np.uint16


def write_tokens(path: Path, ids: list[int] | np.ndarray) -> None:
    arr = np.asarray(ids, dtype=np.int64)
    if arr.size and arr.max() >= np.iinfo(TOKEN_DTYPE).max:
        raise ValueError("token id does not fit in uint16; keep vocab_size below 65535")
    path.parent.mkdir(parents=True, exist_ok=True)
    arr.astype(TOKEN_DTYPE).tofile(path)


class TokenData:
    def __init__(self, data_dir: str | Path, context_length: int, device: str) -> None:
        self.dir = Path(data_dir)
        meta_path = self.dir / "meta.json"
        if not meta_path.exists():
            raise FileNotFoundError(f"{meta_path} not found; run scripts/prepare.py first")
        self.meta = json.loads(meta_path.read_text())
        self.context_length = context_length
        self.device = device
        self.splits: dict[str, tuple[np.memmap, np.memmap | None]] = {}
        for split in ("train", "val"):
            ids = np.memmap(self.dir / f"{split}.bin", dtype=TOKEN_DTYPE, mode="r")
            mask_path = self.dir / f"{split}.mask.bin"
            mask = np.memmap(mask_path, dtype=np.uint8, mode="r") if mask_path.exists() else None
            if len(ids) <= context_length + 1:
                raise ValueError(
                    f"{split} split has only {len(ids)} tokens; it needs more than context_length+1 "
                    f"({context_length + 1}). Add text or lower context_length."
                )
            self.splits[split] = (ids, mask)

    @property
    def is_chat(self) -> bool:
        return self.splits["train"][1] is not None

    def _to_device(self, *tensors):
        if self.device.startswith("cuda"):
            return [t.pin_memory().to(self.device, non_blocking=True) for t in tensors]
        return [t.to(self.device) for t in tensors]

    def get_batch(self, split: str, batch_size: int, generator: torch.Generator | None = None):
        """Random windows. Returns x, y and a loss mask for y (None for plain text)."""
        ids, mask = self.splits[split]
        t = self.context_length
        starts = torch.randint(len(ids) - t - 1, (batch_size,), generator=generator).tolist()
        x = torch.from_numpy(np.stack([ids[s : s + t].astype(np.int64) for s in starts]))
        y = torch.from_numpy(np.stack([ids[s + 1 : s + 1 + t].astype(np.int64) for s in starts]))
        if mask is None:
            x, y = self._to_device(x, y)
            return x, y, None
        m = torch.from_numpy(np.stack([mask[s + 1 : s + 1 + t].astype(np.int64) for s in starts]))
        x, y, m = self._to_device(x, y, m)
        return x, y, m

    def eval_batches(self, split: str, batch_size: int, max_batches: int):
        """Fixed, non-overlapping windows from the start of a split, so every evaluation (and a
        resumed run) measures the same tokens."""
        ids, mask = self.splits[split]
        t = self.context_length
        n_windows = min((len(ids) - 1) // t, batch_size * max_batches)
        for b in range(0, n_windows, batch_size):
            starts = [w * t for w in range(b, min(b + batch_size, n_windows))]
            x = torch.from_numpy(np.stack([ids[s : s + t].astype(np.int64) for s in starts]))
            y = torch.from_numpy(np.stack([ids[s + 1 : s + 1 + t].astype(np.int64) for s in starts]))
            if mask is None:
                yield (*self._to_device(x, y), None)
            else:
                m = torch.from_numpy(np.stack([mask[s + 1 : s + 1 + t].astype(np.int64) for s in starts]))
                yield tuple(self._to_device(x, y, m))
