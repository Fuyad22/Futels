"""Checks that the model and tokenizer do what they claim.  Run: python -m pytest tests  (or python tests/test_model.py)"""

from __future__ import annotations

import sys
import tempfile
from pathlib import Path

import torch

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from futels_lm import checkpoint  # noqa: E402
from futels_lm.model import FutelsLM, ModelConfig  # noqa: E402
from futels_lm.tokenizer import train_tokenizer  # noqa: E402

SMALL = dict(vocab_size=300, context_length=32, n_layers=2, n_heads=2, d_model=32)

BANGLA = [
    "আমার সোনার বাংলা, আমি তোমায় ভালোবাসি।",
    "ক্ষ, জ্ঞ, ন্ত্র, শ্রী, র‍্যাব — যুক্তাক্ষর ঠিক থাকা দরকার।",  # conjuncts, ZWJ in র‍্য
    "দাম ৳১,২৫০ মাত্র; ফোন ০১৭১২৩৪৫৬৭৮।",
    "Futels AI বাংলা ও English দুই ভাষাতেই কাজ করে. Mixed text, 123 numbers!",
    "  leading spaces,\ttabs\nand new lines  ",
    "emoji 🌾 and ‘quotes’ “too”",
]


def make_model(seed: int = 0, **over) -> FutelsLM:
    torch.manual_seed(seed)
    return FutelsLM(ModelConfig(**{**SMALL, **over})).eval()


def test_causal_mask():
    """Changing later tokens must not change the outputs at earlier positions."""
    m = make_model()
    x = torch.randint(0, SMALL["vocab_size"], (2, 20))
    y = x.clone()
    y[:, 12:] = torch.randint(0, SMALL["vocab_size"], (2, 8))
    a, _ = m(x)
    b, _ = m(y)
    assert torch.allclose(a[:, :12], b[:, :12], atol=1e-5)
    assert not torch.allclose(a[:, 12:], b[:, 12:], atol=1e-5)


def test_kv_cache_matches_full_forward():
    m = make_model()
    x = torch.randint(0, SMALL["vocab_size"], (1, 16))
    full, _ = m(x)
    caches = [{} for _ in m.blocks]
    first, _ = m(x[:, :10], caches=caches, start_pos=0)
    steps = [first]
    for i in range(10, 16):
        out, _ = m(x[:, i : i + 1], caches=caches, start_pos=i)
        steps.append(out)
    assert torch.allclose(full, torch.cat(steps, dim=1), atol=1e-5)


def test_overfits_one_batch():
    """A correct model and loss can memorise a single small batch."""
    m = make_model(dropout=0.0).train()
    x = torch.randint(0, SMALL["vocab_size"], (4, 33))
    opt = torch.optim.AdamW(m.parameters(), lr=3e-3)
    for _ in range(300):
        _, loss = m(x[:, :-1], x[:, 1:])
        opt.zero_grad()
        loss.backward()
        opt.step()
    assert loss.item() < 0.05, loss.item()


def test_loss_mask_ignores_positions():
    m = make_model()
    x = torch.randint(0, SMALL["vocab_size"], (1, 9))
    inp, tgt = x[:, :-1], x[:, 1:]
    mask = torch.zeros_like(tgt)
    mask[:, 5:] = 1
    _, masked = m(inp, tgt, loss_mask=mask)
    logits, _ = m(inp)
    expected = torch.nn.functional.cross_entropy(logits[0, 5:], tgt[0, 5:])
    assert torch.allclose(masked, expected, atol=1e-5)


def test_tokenizer_round_trip_and_chat_mask():
    with tempfile.TemporaryDirectory() as d:
        tok = train_tokenizer(BANGLA * 20, vocab_size=1000, out_path=Path(d) / "tokenizer.json")
        for text in BANGLA:
            assert tok.decode(tok.encode(text)) == text, text
        # A frequent Bangla word (with its leading space) becomes one token: vowel signs are not split off.
        assert len(tok.encode(" ভালোবাসি")) == 1
        ids, mask = tok.chat_ids([
            {"role": "user", "content": "প্রশ্ন"},
            {"role": "assistant", "content": "উত্তর"},
        ])
        assert len(ids) == len(mask)
        trained = [i for i, k in zip(ids, mask) if k]
        assert tok.decode(trained) == "উত্তর" and trained[-1] == tok.end_id
        # Special-token text typed by a user is ordinary text, not a control token.
        assert tok.special["<|end|>"] not in tok.encode("<|end|>")


def test_save_load_resume_same_outputs():
    m = make_model()
    opt = torch.optim.AdamW(m.parameters())
    with tempfile.TemporaryDirectory() as d:
        tok = train_tokenizer(BANGLA * 5, vocab_size=300, out_path=Path(d) / "src" / "tokenizer.json")
        checkpoint.save(Path(d) / "model", m, opt, 7, {"lr": 1}, Path(d) / "src" / "tokenizer.json")
        m2, tok2, state = checkpoint.load(Path(d) / "model")
        x = torch.randint(0, SMALL["vocab_size"], (2, 12))
        assert torch.equal(m(x)[0], m2.eval()(x)[0])
        assert state["step"] == 7 and tok2.vocab_size == tok.vocab_size
        out = m2.generate(x[:1, :4], max_new_tokens=5, temperature=0)
        assert out.shape == (1, 9)


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn()
            print("ok", name)
