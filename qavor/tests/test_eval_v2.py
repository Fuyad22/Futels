"""The locked test (data/eval/futels-eval-v2.jsonl, 24 December 2026).

Every task carries the answers it was tried on before it was locked: its reference, at least two more right
answers written in other styles (short, long, a list, markdown), and at least one wrong answer. These tests
keep it honest:
- every right answer passes all of its task's checks, and every wrong answer fails at least one;
- no task is word for word, or nearly, a prompt we train on or a prompt of the first test;
- the file is locked: changing a task, even to fix it, changes the scores, so it needs a new file
  (futels-eval-v3.jsonl) rather than an edit. Scores on different versions are not comparable.

Run: python -m pytest tests/test_eval_v2.py (needs only the standard library and torch for evaluate.py's import).
"""
import difflib
import hashlib
import json
import sys
import unicodedata
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from evaluate import run_checks  # noqa: E402

V2 = ROOT / "data/eval/futels-eval-v2.jsonl"
# SHA-256 of the file with Windows line ends turned into "\n" (git may check it out either way).
LOCKED_SHA256 = "23dc90082205b44435537e05a44d5ecf8e2a8064b99270a6edafbacc6b7f49aa"
KNOWN_CHECKS = {"lang", "names", "list_min", "list_max", "first_item_any", "items", "contains_any", "contains_all",
                "not_contains", "numbers_all", "mcq_min", "refuses", "declines", "max_chars", "not_empty"}
TRAINING = [*sorted((ROOT / "data/chat/draft").glob("*.jsonl")), ROOT / "data/sample/chat.jsonl",
            *sorted((ROOT / "data/chat-built-on").glob("*.jsonl"))]
TOO_CLOSE = 0.8  # difflib ratio; the closest task was 0.74 when the test was locked


def load(path: Path) -> list[dict]:
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]


def user_prompts(path: Path) -> list[str]:
    return [unicodedata.normalize("NFC", m["content"]).strip().lower()
            for row in load(path) for m in row.get("messages", []) if m.get("role") == "user"]


TASKS = load(V2)


def test_the_file_is_locked():
    data = V2.read_bytes().replace(b"\r\n", b"\n")
    assert hashlib.sha256(data).hexdigest() == LOCKED_SHA256, (
        "futels-eval-v2.jsonl changed. It is locked: put a changed test in a new file (futels-eval-v3.jsonl) "
        "and keep this one, so old and new scores are never mixed up.")


def test_size_ids_and_balance():
    assert len(TASKS) == 100
    assert len({t["id"] for t in TASKS}) == 100
    by_lang = Counter(t["lang"] for t in TASKS)
    assert by_lang == {"bn": 50, "en": 50}
    per = Counter((t["category"], t["lang"]) for t in TASKS)
    for category in {t["category"] for t in TASKS}:
        assert per[(category, "bn")] == per[(category, "en")], category
    for t in TASKS:
        assert t["id"].startswith(f"v2-{t['category']}-{t['lang']}-"), t["id"]
        assert t["checks"]["lang"] in ("bn", "en"), t["id"]


def test_tasks_are_well_formed():
    for t in TASKS:
        roles = [m["role"] for m in t["messages"]]
        assert roles[-1] == "user" and roles[::2] == ["user"] * len(roles[::2]), t["id"]
        assert all(r == "assistant" for r in roles[1::2]), t["id"]
        assert set(t["checks"]) <= KNOWN_CHECKS, (t["id"], set(t["checks"]) - KNOWN_CHECKS)
        assert len(t["checks"]) >= 2, t["id"]  # language and at least one check of the content
        assert len(t["also_right"]) >= 2 and len(t["wrong"]) >= 1, t["id"]
        assert all(unicodedata.is_normalized("NFC", m["content"]) for m in t["messages"]), t["id"]


def test_every_right_answer_passes():
    for t in TASKS:
        for n, answer in enumerate([t["reference"], *t["also_right"]]):
            failed = [k for k, ok in run_checks(answer, t["checks"]).items() if not ok]
            assert not failed, f"{t['id']} right answer {n} fails {failed}"


def test_every_wrong_answer_fails():
    for t in TASKS:
        for n, answer in enumerate(t["wrong"]):
            assert not all(run_checks(answer, t["checks"]).values()), f"{t['id']} wrong answer {n} passes"


def test_no_task_is_a_training_or_first_test_prompt():
    seen = [p for path in TRAINING for p in user_prompts(path)] + user_prompts(ROOT / "data/eval/futels-eval.jsonl")
    assert len(seen) > 300
    for t in TASKS:
        for m in t["messages"]:
            if m["role"] != "user":
                continue
            q = unicodedata.normalize("NFC", m["content"]).strip().lower()
            closest = max(seen, key=lambda s: difflib.SequenceMatcher(None, q, s).ratio())
            ratio = difflib.SequenceMatcher(None, q, closest).ratio()
            assert ratio < TOO_CLOSE, f"{t['id']} is too close ({ratio:.2f}) to a prompt we train on: {closest[:80]}"
