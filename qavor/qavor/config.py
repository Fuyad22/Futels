"""Model shape, shared by the PyTorch model (model.py) and the JAX one for TPUs (jax_model.py).

Kept free of torch and jax imports, so each trainer only needs its own framework.
"""

from __future__ import annotations

import math
from dataclasses import asdict, dataclass


@dataclass
class ModelConfig:
    vocab_size: int = 16384
    context_length: int = 512
    n_layers: int = 6
    n_heads: int = 6
    d_model: int = 384
    # Hidden size of the SwiGLU layer; 0 means about 8/3 * d_model, rounded up to a multiple of 64.
    d_ff: int = 0
    dropout: float = 0.0
    rope_base: float = 10000.0
    # Key/value heads. Fewer than n_heads is grouped-query attention (each key/value head serves
    # n_heads / n_kv_heads query heads): a smaller cache and faster replies, as in Llama 3 and Qwen.
    # 0 means n_heads (every query head has its own), which is what every model before 2026-12 used.
    n_kv_heads: int = 0

    def __post_init__(self) -> None:
        if self.d_model % self.n_heads:
            raise ValueError("d_model must be divisible by n_heads")
        if (self.d_model // self.n_heads) % 2:
            raise ValueError("head size (d_model / n_heads) must be even for rotary embeddings")
        if not self.d_ff:
            self.d_ff = 64 * math.ceil(8 * self.d_model / 3 / 64)
        if not self.n_kv_heads:
            self.n_kv_heads = self.n_heads
        if self.n_heads % self.n_kv_heads:
            raise ValueError("n_heads must be a multiple of n_kv_heads")

    @property
    def head_dim(self) -> int:
        return self.d_model // self.n_heads

    @property
    def kv_dim(self) -> int:
        return self.n_kv_heads * self.head_dim

    def num_params(self) -> int:
        """Parameter count with tied input/output embeddings (the same number model.num_params() gives)."""
        d, f, L = self.d_model, self.d_ff, self.n_layers
        per_block = d * (d + 2 * self.kv_dim) + d * d + 3 * d * f + 2 * d
        return self.vocab_size * d + L * per_block + d

    def to_dict(self) -> dict:
        return asdict(self)
