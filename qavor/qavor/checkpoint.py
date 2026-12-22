"""Saving and loading a model folder.

Two layouts, both read by load():
- ckpt.pt (PyTorch trainer): weights, optimizer, step and configs in one pickle.
- model.safetensors + qavor.json (TPU trainer, scripts/train_tpu.py): weights only, in the safetensors
  format, under the same names as the PyTorch model's state_dict. Written without torch.
Both folders also hold tokenizer.json.
"""

from __future__ import annotations

import json
import shutil
from pathlib import Path

import torch

from .model import Qavor, ModelConfig
from .tokenizer import QavorTokenizer


def save(out_dir: Path, model: Qavor, optimizer, step: int, train_cfg: dict, tokenizer_path: Path, extra=None):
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


def _load_safetensors_folder(model_dir: Path):
    from safetensors.torch import load_file

    info = json.loads((model_dir / "qavor.json").read_text())
    model = Qavor(ModelConfig(**info["model_config"]))
    weights = load_file(str(model_dir / "model.safetensors"))
    missing, unexpected = model.load_state_dict(weights, strict=False)
    # head.weight is the embedding matrix itself (tied), so the file leaves it out.
    if set(missing) - {"head.weight"} or unexpected:
        raise ValueError(f"{model_dir}: missing weights {missing}, unexpected weights {unexpected}")
    state = {
        "model_config": info["model_config"],
        "model": None,
        "optimizer": None,
        "step": info.get("step", 0),
        "train_config": info.get("train_config", {}),
        "extra": info.get("extra", {}),
    }
    return model, state


def load(model_dir: str | Path, device: str = "cpu"):
    """Returns (model, tokenizer, raw checkpoint dict)."""
    model_dir = Path(model_dir)
    if (model_dir / "ckpt.pt").exists():
        state = torch.load(model_dir / "ckpt.pt", map_location=device, weights_only=False)
        model = Qavor(ModelConfig(**state["model_config"]))
        model.load_state_dict(state["model"])
    elif (model_dir / "model.safetensors").exists():
        model, state = _load_safetensors_folder(model_dir)
    else:
        raise FileNotFoundError(f"{model_dir} has neither ckpt.pt nor model.safetensors")
    model.to(device)
    tok = QavorTokenizer(model_dir / "tokenizer.json")
    return model, tok, state
