"""Checks on the API's request validation and prompt fitting.  Run: python tests/test_serve.py"""

from __future__ import annotations

import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "scripts"))

from futels_lm.chat import fit_prompt  # noqa: E402
from futels_lm.tokenizer import train_tokenizer  # noqa: E402
from serve import BadRequest, parse_chat_request  # noqa: E402


def rejects(body) -> bool:
    try:
        parse_chat_request(body)
    except BadRequest:
        return True
    return False


def test_valid_request_and_defaults():
    r = parse_chat_request({"messages": [{"role": "system", "content": "Be brief."},
                                         {"role": "user", "content": "হ্যালো"}]})
    assert r["max_tokens"] == 200 and r["temperature"] == 0.7 and len(r["messages"]) == 2


def test_rejects_bad_requests():
    u = {"role": "user", "content": "hi"}
    assert rejects(None) and rejects([]) and rejects({}) and rejects({"messages": []})
    assert rejects({"messages": [{"role": "admin", "content": "hi"}]})
    assert rejects({"messages": [u, {"role": "system", "content": "late system"}, u]})
    assert rejects({"messages": [u, {"role": "assistant", "content": "last"}]})
    assert rejects({"messages": [{"role": "user", "content": "   "}]})
    assert rejects({"messages": [{"role": "user", "content": "x" * 8001}]})
    assert rejects({"messages": [u] * 51})
    assert rejects({"messages": [u], "max_tokens": 0}) and rejects({"messages": [u], "max_tokens": 513})
    assert rejects({"messages": [u], "max_tokens": 1.5}) and rejects({"messages": [u], "max_tokens": True})
    assert rejects({"messages": [u], "temperature": "hot"}) and rejects({"messages": [u], "temperature": 3})


def test_fit_prompt_keeps_system_and_latest_turn():
    with tempfile.TemporaryDirectory() as d:
        tok = train_tokenizer(["hello there friend " * 50, "আমার সোনার বাংলা " * 50], 400, Path(d) / "t.json")
        system = {"role": "system", "content": "SYSTEM RULES"}
        history = [system]
        for i in range(30):
            history += [{"role": "user", "content": f"question {i} " * 5}, {"role": "assistant", "content": "answer " * 5}]
        history.append({"role": "user", "content": "LAST QUESTION"})
        ids = fit_prompt(tok, history, context_length=200, max_new=50)
        text = tok.decode(ids, skip_special=False)
        assert len(ids) <= 150
        assert text.startswith("<|system|>SYSTEM RULES") and "LAST QUESTION" in text
        assert "question 0 " not in text  # oldest turns were dropped
        assert text.endswith("<|assistant|>")


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn()
            print("ok", name)
