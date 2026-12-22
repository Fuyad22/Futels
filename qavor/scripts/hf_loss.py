"""Loss of a Hugging Face causal language model without its full logits.

With a large vocabulary the logits are the biggest thing in memory: Gemma 4 has 262,144 tokens, so its logits
take 0.5 MB per token in float16, and the usual loss adds a float32 copy and a float32 log-softmax, about 3 MB per
token once the backward pass keeps what it needs. A batch of 4 x 1,024 tokens would want about 12 GB on top of the
model, more than a T4 has. Inside `with HeadlessLoss(model) as hl:` the model's output layer is a pass-through, so
the model returns its last hidden states; `hl.nll` then applies the output layer (and Gemma's final soft-cap) only
at the positions that are learned, in chunks of about 64M logits, each recomputed in the backward pass instead of
kept. Leaving the block puts the output layer and the soft-cap back.
"""

from __future__ import annotations

import torch
import torch.nn.functional as F
from torch.utils.checkpoint import checkpoint

CHUNK_LOGITS = 1 << 26  # logits per chunk: 64M, 256 MB in float32


class _PassThrough(torch.nn.Module):
    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return x


def _chunk_nll(head: torch.nn.Module, h: torch.Tensor, target: torch.Tensor, cap: float | None) -> torch.Tensor:
    logits = head(h).float()
    if cap:
        logits = torch.tanh(logits / cap) * cap
    return F.cross_entropy(logits, target.to(logits.device), reduction="none")


class HeadlessLoss:
    def __init__(self, model):
        self.hf = model.get_base_model() if hasattr(model, "get_base_model") else model  # inside a PEFT model
        self.head = self.hf.get_output_embeddings()
        if self.head is None or not hasattr(self.head, "weight"):
            raise SystemExit("the model has no output layer that can be split off")
        cfg = self.hf.config
        found = [cfg, getattr(cfg, "text_config", None), cfg.get_text_config() if hasattr(cfg, "get_text_config") else None]
        self.configs = []
        for c in found:
            if c is not None and hasattr(c, "final_logit_softcapping") and all(c is not s for s, _ in self.configs):
                self.configs.append((c, c.final_logit_softcapping))
        caps = {v for _, v in self.configs if v}
        self.cap = float(caps.pop()) if caps else None
        self.chunk = max(64, CHUNK_LOGITS // self.head.weight.shape[0])

    def __enter__(self) -> "HeadlessLoss":
        for c, _ in self.configs:
            c.final_logit_softcapping = None  # applied in _chunk_nll instead
        self.hf.set_output_embeddings(_PassThrough())
        return self

    def __exit__(self, *exc) -> None:
        self.hf.set_output_embeddings(self.head)
        for c, v in self.configs:
            c.final_logit_softcapping = v

    def nll(self, model, batch: dict) -> tuple[torch.Tensor, torch.Tensor, torch.Tensor]:
        """Negative log-likelihood of the learned tokens (labels != -100, each predicted from the token before):
        (sum over the batch, sum per row, learned tokens per row)."""
        batch = dict(batch)
        labels = batch.pop("labels")
        hidden = model(**batch).logits  # the last hidden states, through the pass-through
        y = labels[:, 1:].to(hidden.device)
        keep = y != -100
        h, target = hidden[:, :-1][keep], y[keep]
        parts = []
        for i in range(0, h.shape[0], self.chunk):
            args = (self.head, h[i : i + self.chunk], target[i : i + self.chunk], self.cap)
            parts.append(checkpoint(_chunk_nll, *args, use_reentrant=False) if torch.is_grad_enabled()
                         else _chunk_nll(*args))
        per_token = torch.cat(parts) if parts else hidden.new_zeros(0, dtype=torch.float32)
        rows = keep.nonzero()[:, 0].to(per_token.device)
        per_row = torch.zeros(labels.shape[0], dtype=per_token.dtype, device=per_token.device).index_add_(0, rows, per_token)
        return per_token.sum(), per_row, keep.sum(1)
