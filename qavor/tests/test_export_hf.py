"""A Qavor model exported to the Hugging Face Llama format gives the same outputs as Qavor itself.
Run: python -m pytest tests/test_export_hf.py"""

from __future__ import annotations

import sys
from pathlib import Path

import pytest
import torch

pytest.importorskip("transformers")
pytest.importorskip("safetensors")

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

from qavor import checkpoint  # noqa: E402
from qavor.model import ModelConfig, Qavor  # noqa: E402
from qavor.tokenizer import train_tokenizer  # noqa: E402

TEXT = ["আমার সোনার বাংলা, আমি তোমায় ভালোবাসি।", "Futels AI works in Bangla and English."] * 30


@pytest.mark.parametrize("n_kv_heads", [0, 2])
def test_export_matches_qavor(tmp_path, n_kv_heads):
    from export_hf import export
    from transformers import AutoModelForCausalLM, AutoTokenizer

    tok = train_tokenizer(TEXT, 300, tmp_path / "tokenizer.json")
    torch.manual_seed(0)
    model = Qavor(ModelConfig(vocab_size=tok.vocab_size, context_length=64, n_layers=2, n_heads=4, d_model=64,
                              n_kv_heads=n_kv_heads))
    checkpoint.save(tmp_path / "m", model, None, 0, {}, tmp_path / "tokenizer.json")
    export(tmp_path / "m", tmp_path / "hf")

    hf = AutoModelForCausalLM.from_pretrained(tmp_path / "hf").eval()
    hf_tok = AutoTokenizer.from_pretrained(tmp_path / "hf")
    text = "আমার সোনার বাংলা Futels"
    assert hf_tok(text, add_special_tokens=False).input_ids == tok.encode(text)
    ids = torch.tensor([[tok.eot_id] + tok.encode(text)])
    with torch.no_grad():
        assert (hf(input_ids=ids).logits - model.eval()(ids)[0]).abs().max() < 1e-4
