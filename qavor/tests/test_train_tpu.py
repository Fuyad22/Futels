"""The TPU trainer, run on 8 simulated CPU devices: weights and optimizer state split across devices,
a stopped-and-resumed run ends exactly where an uninterrupted one does, and PyTorch reads its models.
Run: python -m pytest tests/test_train_tpu.py   (about a minute)"""

from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

import numpy as np
import pytest
import torch

pytest.importorskip("jax")
pytest.importorskip("optax")
pytest.importorskip("safetensors")

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from qavor import checkpoint  # noqa: E402
from qavor.tokenizer import train_tokenizer  # noqa: E402
from qavor.webdata import Mixture, TokenSource, warm_page_cache  # noqa: E402

TEXT = ["আমার সোনার বাংলা, আমি তোমায় ভালোবাসি।", "Futels AI works in Bangla and English.",
        "দাম ৳১,২৫০ মাত্র; ফোন করুন।", "The quick brown fox jumps over the lazy dog."] * 20

CONFIG = {
    "model": {"vocab_size": 512, "context_length": 32, "n_layers": 2, "n_heads": 4, "n_kv_heads": 2, "d_model": 64},
    "train": {"global_batch": 32, "micro_batch": 16, "max_steps": 12, "lr": 3e-3, "min_lr": 3e-4, "warmup_steps": 2,
              "schedule": "wsd", "decay_fraction": 0.25, "eval_every": 4, "eval_windows": 16, "log_every": 2,
              "save_every": 100, "compute_dtype": "float32", "remat": "dots", "loss_chunks": 2, "z_loss": 1e-4,
              "ckpt_opt_dtype": "bfloat16"},
    "data": {"mixture": {"a": 0.6, "b": 0.4}},
}


def make_source(dirpath: Path, name: str, tok_path: Path, seed: int) -> Path:
    rng = np.random.default_rng(seed)
    dirpath.mkdir(parents=True)
    rng.integers(0, 500, 20_000).astype(np.uint16).tofile(dirpath / "train-00000.bin")
    rng.integers(0, 500, 4_000).astype(np.uint16).tofile(dirpath / "val.bin")
    (dirpath / "tokenizer.json").write_bytes(tok_path.read_bytes())
    (dirpath / "meta.json").write_text(json.dumps({
        "name": name, "tokenizer_sha256": "test", "vocab_size": 500, "train_files": ["train-00000.bin"],
        "train_tokens": 20_000, "val_file": "val.bin", "val_tokens": 4_000, "val_bytes": 12_000}))
    return dirpath


@pytest.fixture(scope="module")
def setup(tmp_path_factory):
    tmp = tmp_path_factory.mktemp("tpu")
    tok = train_tokenizer(TEXT, 300, tmp / "tok" / "tokenizer.json")
    assert tok.vocab_size <= 500
    a = make_source(tmp / "a", "a", tmp / "tok" / "tokenizer.json", 1)
    b = make_source(tmp / "b", "b", tmp / "tok" / "tokenizer.json", 2)
    cfg = tmp / "config.json"
    cfg.write_text(json.dumps(CONFIG))
    return tmp, cfg, a, b


def run(cfg, out, a, b, *extra):
    env = dict(os.environ, XLA_FLAGS="--xla_force_host_platform_device_count=8", JAX_PLATFORMS="cpu",
               PYTHONIOENCODING="utf-8")
    r = subprocess.run([sys.executable, str(ROOT / "scripts" / "train_tpu.py"), "--config", str(cfg), "--out", str(out),
                        "--data", f"a={a}", "--data", f"b={b}", *extra],
                       env=env, capture_output=True, text=True, timeout=600)
    assert r.returncode == 0, r.stdout + r.stderr
    return r.stdout


def test_stop_and_resume_gives_the_same_model(setup):
    tmp, cfg, a, b = setup
    out = run(cfg, tmp / "straight", a, b)
    assert "8 x cpu" in out and "done at step 12" in out
    run(cfg, tmp / "split", a, b, "--stop-at-step", "5")
    status = json.loads((tmp / "split" / "status.json").read_text())
    assert status == {**status, "finished": False, "step": 5}
    run(cfg, tmp / "split", a, b, "--resume")
    from safetensors.numpy import load_file

    w1 = load_file(str(tmp / "straight" / "last" / "model.safetensors"))
    w2 = load_file(str(tmp / "split" / "last" / "model.safetensors"))
    # The optimizer state is saved in bfloat16 here, so a resumed run is close, not bit-identical.
    assert max(float(np.abs(w1[k] - w2[k]).max()) for k in w1) < 1e-3
    assert (tmp / "split" / "pre_decay" / "state.npz").exists()
    log = [json.loads(line) for line in (tmp / "split" / "log.jsonl").read_text().splitlines()]
    assert [r["step"] for r in log if "val_loss" in r] == [4, 8, 12]


def test_pytorch_reads_the_tpu_model(setup):
    tmp, cfg, a, b = setup
    best = tmp / "straight" / "best"
    model, tok, state = checkpoint.load(best)
    windows = torch.from_numpy(TokenSource(a).val_windows(16, 33).astype(np.int64))
    with torch.no_grad():
        _, loss = model(windows[:, :-1], windows[:, 1:])
    assert abs(float(loss) - state["extra"]["last_eval"]["val_loss_a"]) < 1e-3


def test_batches_depend_only_on_the_step(setup):
    tmp, cfg, a, b = setup
    srcs = {"a": TokenSource(a), "b": TokenSource(b)}
    m1, m2 = Mixture(srcs, {"a": 0.6, "b": 0.4}, 7), Mixture(srcs, {"a": 0.6, "b": 0.4}, 7)
    assert np.array_equal(m1.batch(3, 8, 33), m2.batch(3, 8, 33))
    assert not np.array_equal(m1.batch(3, 8, 33), m1.batch(4, 8, 33))


def test_a_source_made_in_parts(setup, tmp_path):
    tmp, cfg, a, b = setup
    tok = a / "tokenizer.json"
    p1 = make_source(tmp_path / "part1" / "a", "a", tok, 3)
    p2 = make_source(tmp_path / "part2" / "a", "a", tok, 4)

    def set_files(p, files):
        m = json.loads((p / "meta.json").read_text())
        m["files_done"] = files
        (p / "meta.json").write_text(json.dumps(m))

    set_files(p1, ["file0"])
    set_files(p2, ["file1"])
    src = TokenSource(f"{p2},{p1}")  # joined in sorted order, whatever order they are given in
    assert src.dirs == [p1, p2] and src.train_tokens == 40_000 and src.meta["train_tokens"] == 40_000
    assert np.array_equal(np.asarray(src.val), np.fromfile(p1 / "val.bin", dtype=np.uint16))
    assert src.sample_windows(np.random.default_rng(0), 4, 33).shape == (4, 33)
    set_files(p2, ["file0"])
    with pytest.raises(ValueError, match="repeats"):
        TokenSource([p1, p2])
    with pytest.raises(ValueError, match="different sources"):
        TokenSource([p1, b])


def test_warming_the_cache_reads_the_files_and_changes_no_batch(setup):
    """The warm-up only reads the token files through once; the windows each step draws stay the same."""
    _, _, a, b = setup
    mix = lambda: Mixture({"a": TokenSource(a), "b": TokenSource(b)}, {"a": 0.6, "b": 0.4}, seed=7)
    before = mix().batch(3, 8, 33)
    said = []
    paths = TokenSource(a).train_paths + TokenSource(b).train_paths
    thread = warm_page_cache(paths, readers=2, log=lambda m, **_: said.append(m))
    thread.join(timeout=60)
    assert not thread.is_alive()
    assert any("read 2 token files" in m for m in said), said
    np.testing.assert_array_equal(before, mix().batch(3, 8, 33))
    # a budget too small for the second file: only the first (the most used) is read
    said.clear()
    size = paths[0].stat().st_size
    warm_page_cache(paths, budget_bytes=size + 1, log=lambda m, **_: said.append(m)).join(timeout=60)
    assert any("1 token files" in m and "left out" in m for m in said), said
    assert any("read 1 token files" in m for m in said), said
    assert warm_page_cache(paths, budget_bytes=0, log=lambda m, **_: said.append(m)) is None

