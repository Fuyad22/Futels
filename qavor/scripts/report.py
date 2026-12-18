"""Record a finished training run and compare it with earlier runs.

  python scripts/report.py --run out/small-110m-wiki --config configs/small-110m-wiki.json --save runs

Reads <run>/log.jsonl (held-out loss at each evaluation), <run>/best/data_meta.json (which data and
tokenizer) and, if evaluate.py has been run on it, <run>/best/eval-summary.json (the 100-task test
set). Writes one JSON record per run to --save (runs/ is kept in git, so results survive the GPU
machine) and prints how the run compares with the best earlier run on the same tokenizer.

Held-out loss is only comparable between runs that share a tokenizer (loss is per token), so the
comparison only uses runs with the same tokenizer_sha256, or, for records without one, the same
data name and vocabulary size. Exit code 0 unless --fail-if-worse is given and the run is worse.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import platform
import subprocess
import sys
from pathlib import Path


def read_jsonl(path: Path) -> list[dict]:
    return [json.loads(l) for l in path.read_text(encoding="utf-8").splitlines() if l.strip()]


def git_commit(cwd: Path) -> str | None:
    try:
        out = subprocess.run(["git", "rev-parse", "--short=12", "HEAD"], cwd=cwd, capture_output=True,
                             text=True, check=True)
        dirty = subprocess.run(["git", "status", "--porcelain", "--untracked-files=no"], cwd=cwd,
                               capture_output=True, text=True).stdout.strip()
        return out.stdout.strip() + ("-dirty" if dirty else "")
    except (OSError, subprocess.CalledProcessError):
        return None


def hardware() -> str:
    try:
        import torch
        if torch.cuda.is_available():
            return f"{torch.cuda.device_count()}x {torch.cuda.get_device_name(0)}"
    except ImportError:
        pass
    return f"CPU ({platform.processor() or platform.machine()})"


def build_record(run: Path, name: str, config: Path | None, data_name: str | None) -> dict:
    log = read_jsonl(run / "log.jsonl")
    evals = [r for r in log if "val_loss" in r]
    if not evals:
        raise SystemExit(f"{run}/log.jsonl has no evaluations yet")
    best = min(evals, key=lambda r: r["val_loss"])
    steps = [r for r in log if "tokens_per_sec" in r]
    meta_path = run / "best" / "data_meta.json"
    meta = json.loads(meta_path.read_text()) if meta_path.exists() else {}
    rec = {
        "name": name,
        "date": dt.date.today().isoformat(),
        "git_commit": git_commit(run),
        "hardware": hardware(),
        "config": str(config) if config else None,
        "config_values": json.loads(config.read_text()) if config and config.exists() else None,
        "data": {
            "name": data_name,
            "kind": meta.get("kind"),
            "tokenizer_sha256": meta.get("tokenizer_sha256"),
            "vocab_size": meta.get("vocab_size"),
            "train_tokens": meta.get("train_tokens"),
            "val_tokens": meta.get("val_tokens"),
        },
        "training": {
            "last_step": max(r["step"] for r in log),
            "elapsed_minutes": round(steps[-1]["elapsed_s"] / 60, 1) if steps else None,
            "tokens_per_sec": steps[-1]["tokens_per_sec"] if steps else None,
        },
        "validation": {
            "best_val_loss": round(best["val_loss"], 4),
            "best_step": best["step"],
            "train_loss_at_best": round(best["train_loss"], 4),
            "last_val_loss": round(evals[-1]["val_loss"], 4),
            "unigram_baseline_val_loss": meta.get("unigram_baseline_val_loss"),
        },
        "test_set": None,
    }
    summary_path = run / "best" / "eval-summary.json"
    if summary_path.exists():
        s = json.loads(summary_path.read_text())
        overall = s["by_category"]["all"]
        rec["parameters"] = s.get("parameters")
        rec["test_set"] = {"passed": overall["passed"], "items": overall["n"],
                           "reference_loss": overall["reference_loss"],
                           "by_category": {k: v for k, v in s["by_category"].items()
                                           if k != "all" and not k.startswith("lang:")}}
    return rec


def comparable(a: dict, b: dict) -> bool:
    ta, tb = a["data"].get("tokenizer_sha256"), b["data"].get("tokenizer_sha256")
    if ta and tb:
        return ta == tb
    return (a["data"].get("name"), a["data"].get("vocab_size")) == (b["data"].get("name"), b["data"].get("vocab_size"))


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--run", required=True, help="training output folder (has log.jsonl and best/)")
    ap.add_argument("--name", help="run name (default: the folder name)")
    ap.add_argument("--config", help="the config file the run used")
    ap.add_argument("--data-name", help="short name of the training data, e.g. wiki-bn-en")
    ap.add_argument("--save", help="folder to write <name>.json into (e.g. runs)")
    ap.add_argument("--runs", default="runs", help="folder of earlier run records to compare with")
    ap.add_argument("--fail-if-worse", action="store_true", help="exit 1 if held-out loss is worse than the best")
    args = ap.parse_args()

    run = Path(args.run)
    name = args.name or run.name
    rec = build_record(run, name, Path(args.config) if args.config else None, args.data_name)

    others = []
    runs_dir = Path(args.runs)
    if runs_dir.is_dir():
        for f in sorted(runs_dir.glob("*.json")):
            r = json.loads(f.read_text())
            if r.get("name") != name and comparable(rec, r):
                others.append(r)

    v = rec["validation"]
    base = v["unigram_baseline_val_loss"]
    print(f"\nrun {name}: best held-out loss {v['best_val_loss']:.4f} at step {v['best_step']} "
          f"(last {v['last_val_loss']:.4f}" + (f"; word-count baseline {base}" if base else "") + ")")
    if v["last_val_loss"] > v["best_val_loss"] + 0.05:
        print("  note: held-out loss rose after its best step, so the model started to memorise; best/ "
              "holds the weights from before that")
    if rec["test_set"]:
        t = rec["test_set"]
        print(f"  test set: {t['passed']}/{t['items']} passed, reference loss {t['reference_loss']:.3f}")

    worse = False
    if others:
        prev = min(others, key=lambda r: r["validation"]["best_val_loss"])
        diff = v["best_val_loss"] - prev["validation"]["best_val_loss"]
        worse = diff > 0
        verdict = "better than" if diff < 0 else "worse than" if diff > 0 else "the same as"
        print(f"  {verdict} the best earlier run on this tokenizer, {prev['name']} "
              f"({prev['validation']['best_val_loss']:.4f}), by {abs(diff):.4f}")
        if rec["test_set"] and prev.get("test_set"):
            pt = prev["test_set"]
            print(f"  test set then: {pt['passed']}/{pt['items']} passed, reference loss {pt['reference_loss']:.3f}")
    else:
        print("  no earlier run on this tokenizer to compare with")

    if args.save:
        out = Path(args.save)
        out.mkdir(parents=True, exist_ok=True)
        (out / f"{name}.json").write_text(json.dumps(rec, indent=2, ensure_ascii=False) + "\n")
        print(f"  saved {out / f'{name}.json'}")
    if args.fail_if_worse and worse:
        sys.exit(1)


if __name__ == "__main__":
    main()
