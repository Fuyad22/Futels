"""Train Futels LM on a Modal GPU (https://modal.com). Runs scripts/gpu_run.sh in the cloud.

On your own computer, once:

    pip install modal
    modal setup                      # opens the browser to log in to Modal

Then, from the futels-lm folder:

    modal run scripts/modal_train.py --max-steps 20    # quick check (~20-40 min, mostly the corpus)
    modal run --detach scripts/modal_train.py          # the full run; keeps going if you close the terminal

Everything is kept in a Modal Volume called "futels-lm-runs": the Wikipedia download, the token files and
the checkpoints. So a second run skips the finished steps and training resumes where it stopped (a
checkpoint is saved every 100 steps). Get the results back with:

    modal volume ls futels-lm-runs out
    modal volume get futels-lm-runs out/small-110m-wiki-best.tar.gz .
    modal volume get futels-lm-runs out/run.log .

Watch a detached run at https://modal.com/apps, or stop it with `modal app stop futels-lm`.
GPU type: set FUTELS_GPU before `modal run` (default A100; e.g. FUTELS_GPU=H100 is faster but costs more
per hour). You pay only while the GPU runs; check Modal's pricing page for the current price per hour.
"""

from __future__ import annotations

import os
import subprocess
import threading
from pathlib import Path

import modal

HERE = Path(__file__).resolve().parent.parent  # the futels-lm folder
APP_DIR = "/root/futels-lm"
VOL_DIR = "/vol"
GPU = os.environ.get("FUTELS_GPU", "A100")

image = (
    modal.Image.debian_slim(python_version="3.12")
    # A C compiler for torch.compile (Triton builds small helpers at run time).
    .apt_install("build-essential")
    .pip_install("torch>=2.15.0", "tokenizers>=0.20", "numpy>=1.26", "pyarrow>=15")
    .add_local_dir(
        HERE,
        APP_DIR,
        ignore=[".venv", ".venv/**", "data/raw/**", "data/tokens/**", "data/cache/**", "out/**", "**/__pycache__/**", "*.tar.gz"],
    )
)

volume = modal.Volume.from_name("futels-lm-runs", create_if_missing=True)
app = modal.App("futels-lm", image=image)


def _link_to_volume() -> None:
    """data/raw, data/tokens and out live on the Volume, so they survive between runs."""
    for rel in ("data/raw", "data/tokens", "out"):
        target = Path(VOL_DIR) / rel
        target.mkdir(parents=True, exist_ok=True)
        link = Path(APP_DIR) / rel
        if link.is_symlink() or link.exists():
            continue
        link.parent.mkdir(parents=True, exist_ok=True)
        link.symlink_to(target, target_is_directory=True)


@app.function(
    gpu=GPU,
    volumes={VOL_DIR: volume},
    timeout=24 * 60 * 60,  # Modal's longest; a longer run just continues on the next `modal run`
    retries=modal.Retries(max_retries=2, initial_delay=10.0),  # if the machine is taken away, start again and resume
    cpu=8,
    memory=32 * 1024,
)
def train(config: str = "configs/small-110m-wiki.json", max_steps: int = 0, en_articles: int = 40000) -> str:
    _link_to_volume()
    env = {**os.environ, "CONFIG": config, "EN_ARTICLES": str(en_articles), "PYTHON": "python"}
    name = Path(config).stem
    if max_steps:
        # A short check run writes to its own folder, so it never mixes with the real run's checkpoints.
        env["MAX_STEPS"] = str(max_steps)
        name = f"check-{name}"
        env["OUT"] = f"out/{name}"

    # Save progress to the Volume every 10 minutes, not only at the end.
    stop = threading.Event()

    def autosave() -> None:
        while not stop.wait(600):
            try:
                volume.commit()
            except Exception as e:  # a failed save is retried next time
                print(f"[modal] saving to the volume failed: {e}", flush=True)

    threading.Thread(target=autosave, daemon=True).start()
    log_path = Path(VOL_DIR) / "out" / "run.log"
    try:
        with open(log_path, "a", encoding="utf-8") as log:
            proc = subprocess.Popen(
                ["bash", "scripts/gpu_run.sh"], cwd=APP_DIR, env=env,
                stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1,
            )
            assert proc.stdout is not None
            for line in proc.stdout:
                print(line, end="", flush=True)
                log.write(line)
            code = proc.wait()
    finally:
        stop.set()
        volume.commit()
    if code != 0:
        raise RuntimeError(f"gpu_run.sh stopped with exit code {code}; see out/run.log on the volume")
    return f"Done. Download with: modal volume get futels-lm-runs out/{name}-best.tar.gz ."


@app.local_entrypoint()
def main(config: str = "configs/small-110m-wiki.json", max_steps: int = 0, en_articles: int = 40000) -> None:
    print(f"Training {config} on a {GPU} GPU (results are kept in the Modal volume 'futels-lm-runs')")
    print(train.remote(config=config, max_steps=max_steps, en_articles=en_articles))
