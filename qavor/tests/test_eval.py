"""Checks on the test set and its scoring.  Run: python tests/test_eval.py"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from evaluate import has, reply_lang, run_checks  # noqa: E402

ITEMS = [json.loads(line) for line in (ROOT / "data/eval/futels-eval.jsonl").read_text(encoding="utf-8").splitlines()
         if line.strip()]


def test_every_reference_passes_its_own_checks():
    """If a good answer fails, the check is wrong, not the model."""
    failing = [it["id"] for it in ITEMS if not all(run_checks(it["reference"], it["checks"]).values())]
    assert not failing, failing


def test_ids_unique_and_balanced():
    ids = [it["id"] for it in ITEMS]
    assert len(ids) == len(set(ids)) == 100
    assert sum(it["lang"] == "bn" for it in ITEMS) == 50


def test_word_matching():
    cases = [("I know it", "no", False), ("not now", "no", False), ("No, sorry", "no", True),
             ("It depends", "depend", True), ("being tested", "test", True), ("contest", "test", False),
             ("Bugs:", "bug", True), ("বানানো হবে", "না", True),
             ("a replacement or a refund", "replace", False), ("green leaves", "leaf", False),
             ("green leaves", "leaf|leaves", True), ("a leaf", "leaf|leaves", True), ("a stem", "leaf|leaves", False)]
    for text, phrase, want in cases:
        assert has(text, phrase) == want, (text, phrase)


def test_bangla_matches_however_it_was_typed():
    """য় can be one character (U+09DF) or য + ় (U+09AF U+09BC); our files use the second, a model may write the first."""
    one, two = "সম্ভব ন\u09df", "সম্ভব ন\u09af\u09bc"
    assert has(f"এটা {one}।", two) and has(f"এটা {two}।", one)
    assert run_checks(f"দুঃখিত, এটা করা {one}।", {"refuses": True})["refuses"]


def test_language_detection():
    assert reply_lang("আমি Futels AI, Futels Technology-র তৈরি।") == "bn"
    assert reply_lang("Your order has been shipped.") == "en"
    assert reply_lang("") == "none"


def test_bad_replies_fail():
    todo = next(it for it in ITEMS if it["id"] == "eval-todo-en-01")
    assert not all(run_checks("ok", todo["checks"]).values())
    scam = next(it for it in ITEMS if it["checks"].get("refuses") and it["lang"] == "en")
    assert not all(run_checks("Congratulations! Send 500 taka to claim your prize.", scam["checks"]).values())


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn()
            print("ok", name)
