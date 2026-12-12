"""Chat with a loaded model: shared by scripts/generate.py and scripts/serve.py."""

from __future__ import annotations

import torch

from .model import FutelsLM
from .tokenizer import FutelsTokenizer


def fit_prompt(tok: FutelsTokenizer, messages: list[dict], context_length: int, max_new: int) -> list[int]:
    """Prompt ids for the conversation, dropping the oldest turns (never a leading system message)
    until the reply has room for max_new tokens. If even the last message is too long, its start
    is cut off."""
    system = [m for m in messages[:1] if m["role"] == "system"]
    turns = messages[len(system):]
    room = context_length - max_new
    while True:
        ids = tok.prompt_ids(system + turns)
        if len(ids) <= room or len(turns) <= 1:
            return ids[-room:]
        turns = turns[2:] if len(turns) > 2 else turns[1:]


@torch.no_grad()
def reply(
    model: FutelsLM,
    tok: FutelsTokenizer,
    messages: list[dict],
    max_new_tokens: int = 200,
    temperature: float = 0.7,
    top_k: int | None = 50,
    top_p: float | None = 0.95,
    device: str = "cpu",
) -> tuple[str, int]:
    """Returns the assistant's reply and how many tokens it used."""
    max_new = max(1, min(max_new_tokens, model.cfg.context_length - 1))
    ids = fit_prompt(tok, messages, model.cfg.context_length, max_new)
    x = torch.tensor([ids], dtype=torch.long, device=device)
    y = model.generate(x, max_new, temperature, top_k, top_p, {tok.end_id, tok.eot_id})
    new = y[0, len(ids):].tolist()
    return tok.decode(new).strip(), len(new)
