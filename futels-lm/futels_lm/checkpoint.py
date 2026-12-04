"""Saving and loading a model folder: ckpt.pt (weights, optimizer, step) and tokenizer.json."""

from __future__ import annotations

import shutil
from pathlib import Path

import torch

from .model import FutelsLM, ModelConfig
from .tokenizer import FutelsTokenizer


def save(out_dir: Path, model: FutelsLM, optimizer, step: int, train_cfg: dict, tokenizer_path: Path, extra=None):
    out_dir.mkdir(parents=True, exist_ok=True)
    state = {
        "model_config": model.cfg.to_dict(),
        "model": model.state_dict(),
        "optimizer": optimizer.state_dict() if optimizer is not None else None,
        "step": step,
        "train_config": train_cfg,
        "extra": extra or {},
    }
    tmp = out_dir / "ckpt.pt.tmp"
    torch.save(state, tmp)
    tmp.replace(out_dir / "ckpt.pt")  # never leave a half-written checkpoint
    if Path(tokenizer_path).resolve() != (out_dir / "tokenizer.json").resolve():
        shutil.copyfile(tokenizer_path, out_dir / "tokenizer.json")


def load(model_dir: str | Path, device: str = "cpu"):
    """Returns (model, tokenizer, raw checkpoint dict)."""
    model_dir = Path(model_dir)
    state = torch.load(model_dir / "ckpt.pt", map_location=device, weights_only=False)
    model = FutelsLM(ModelConfig(**state["model_config"]))
    model.load_state_dict(state["model"])
    model.to(device)
    tok = FutelsTokenizer(model_dir / "tokenizer.json")
    return model, tok, state
