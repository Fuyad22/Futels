"""Checks on the run report and comparison.  Run: python -m pytest tests  (or python tests/test_report.py)"""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from report import build_record, comparable  # noqa: E402


def make_run(folder: Path, val_losses: list[float], sha: str | None = "abc", vocab: int = 32768) -> Path:
    (folder / "best").mkdir(parents=True)
    rows = [{"step": 1, "loss": 9.0, "lr": 1e-4, "grad_norm": 1.0, "tokens_per_sec": 1000, "elapsed_s": 60}]
    for i, v in enumerate(val_losses, 1):
        rows.append({"step": i * 100, "train_loss": v - 0.1, "train_ppl": 1.0, "val_loss": v, "val_ppl": 1.0})
    (folder / "log.jsonl").write_text("".join(json.dumps(r) + "\n" for r in rows))
    (folder / "best" / "data_meta.json").write_text(json.dumps(
        {"kind": "pretrain", "tokenizer_sha256": sha, "vocab_size": vocab, "train_tokens": 10, "val_tokens": 2,
         "unigram_baseline_val_loss": 8.3}))
    return folder


def test_record_picks_lowest_held_out_loss():
    with tempfile.TemporaryDirectory() as d:
        rec = build_record(make_run(Path(d) / "r", [7.0, 6.1, 6.4]), "r", None, "wiki-bn-en")
        v = rec["validation"]
        assert (v["best_val_loss"], v["best_step"], v["last_val_loss"]) == (6.1, 200, 6.4)
        assert rec["data"]["tokenizer_sha256"] == "abc" and rec["test_set"] is None


def test_only_same_tokenizer_is_comparable():
    a = {"data": {"tokenizer_sha256": "x", "name": "wiki-bn-en", "vocab_size": 32768}}
    assert comparable(a, {"data": {"tokenizer_sha256": "x", "name": "other", "vocab_size": 1}})
    assert not comparable(a, {"data": {"tokenizer_sha256": "y", "name": "wiki-bn-en", "vocab_size": 32768}})
    # A hand-written record with no hash falls back to data name and vocabulary size.
    assert comparable(a, {"data": {"tokenizer_sha256": None, "name": "wiki-bn-en", "vocab_size": 32768}})
    assert not comparable(a, {"data": {"tokenizer_sha256": None, "name": "wiki-bn-en", "vocab_size": 4096}})


def test_fail_if_worse_against_saved_runs():
    with tempfile.TemporaryDirectory() as d:
        d = Path(d)
        runs = d / "runs"
        old = make_run(d / "old", [6.0])
        script = [sys.executable, str(ROOT / "scripts" / "report.py")]
        subprocess.run(script + ["--run", str(old), "--save", str(runs), "--runs", str(runs)], check=True,
                       capture_output=True)
        worse = make_run(d / "worse", [6.5])
        r = subprocess.run(script + ["--run", str(worse), "--runs", str(runs), "--fail-if-worse"],
                           capture_output=True, text=True)
        assert r.returncode == 1 and "worse than" in r.stdout
        better = make_run(d / "better", [5.5])
        r = subprocess.run(script + ["--run", str(better), "--runs", str(runs), "--fail-if-worse"],
                           capture_output=True, text=True)
        assert r.returncode == 0 and "better than" in r.stdout
        other_tok = make_run(d / "other", [9.0], sha="zzz")
        r = subprocess.run(script + ["--run", str(other_tok), "--runs", str(runs), "--fail-if-worse"],
                           capture_output=True, text=True)
        assert r.returncode == 0 and "no earlier run" in r.stdout


def test_saved_records_are_valid():
    for f in sorted((ROOT / "runs").glob("*.json")):
        rec = json.loads(f.read_text())
        assert rec["name"] == f.stem, f
        assert rec["validation"]["best_val_loss"] > 0 and rec["data"]["vocab_size"], f


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn()
            print("ok", name)
