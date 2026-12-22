#!/usr/bin/env bash
# One command for a fresh GPU machine: install, build the Wikipedia corpus, train small-110m,
# and write samples. Safe to run again: finished steps are skipped and training resumes from its
# last checkpoint (saved every 100 steps).
#
#   git clone https://github.com/Fuyad22/Futels.git && cd Futels/qavor
#   tmux new -s train            # so training survives a dropped SSH connection
#   bash scripts/gpu_run.sh 2>&1 | tee run.log
#
# Settings (environment variables):
#   CONFIG     model/training config      (default configs/small-110m-wiki.json)
#   OUT        output folder              (default out/<config name>)
#   MAX_STEPS  stop after this many steps (default: the config's max_steps)
#   EN_ARTICLES English Wikipedia articles to add (default 40000)
#   ALLOW_CPU=1  run without a GPU (only for checking this script; training would take months)
#   SKIP_VENV=1  use the Python and packages already installed (the training image, Dockerfile.train)
#   EVAL_LIMIT   test-set tasks to score after training (default: all 100)
#   KEEP_TORCH   1 = keep the PyTorch the machine already has, 0 = install requirements.lock's.
#                Default: keep it if it can already see a GPU (AMD ROCm images, NVIDIA images), because
#                PyPI's build is CUDA-only and would replace a working ROCm PyTorch.
#   COMPILE=0    train without torch.compile (if compiling fails on a new GPU or driver)
#   TORCH_INDEX  where to get PyTorch, for a CUDA driver older than PyPI's build needs (PyPI's torch
#                2.16 is built for CUDA 13.2; nvidia-smi shows the highest CUDA the driver supports),
#                e.g. TORCH_INDEX=https://download.pytorch.org/whl/cu128
set -euo pipefail

cd "$(dirname "$0")/.."
CONFIG=${CONFIG:-configs/small-110m-wiki.json}
NAME=$(basename "$CONFIG" .json)
OUT=${OUT:-out/$NAME}
DATA=data/tokens/wiki-bn-en
EN_ARTICLES=${EN_ARTICLES:-40000}
PY=${PYTHON:-python3}

step() { printf '\n=== %s ===\n' "$*"; }

step "1/6 Python environment"
if [ "${SKIP_VENV:-0}" != 1 ]; then
  if [ ! -x .venv/bin/python ]; then
    # --system-site-packages reuses a PyTorch that the GPU image already has, if it is new enough.
    "$PY" -m venv --system-site-packages .venv
  fi
  .venv/bin/python -m pip install -q --upgrade pip
  if [ "${KEEP_TORCH:-auto}" = auto ]; then
    if .venv/bin/python -c "import torch, sys; sys.exit(0 if torch.cuda.is_available() else 1)" 2>/dev/null; then
      KEEP_TORCH=1
    else
      KEEP_TORCH=0
    fi
  fi
  if [ "$KEEP_TORCH" = 1 ]; then
    echo "keeping the machine's PyTorch; installing the other tested versions"
    grep -v '^torch==' requirements.lock > .venv/requirements-no-torch.txt
    .venv/bin/python -m pip install -q -r .venv/requirements-no-torch.txt
  else
    # The tested versions (requirements.lock).
    if [ -n "${TORCH_INDEX:-}" ]; then
      .venv/bin/python -m pip install -q "$(grep '^torch==' requirements.lock)" --index-url "$TORCH_INDEX"
    fi
    .venv/bin/python -m pip install -q -r requirements.lock
  fi
  PY=.venv/bin/python
fi
"$PY" - <<'EOF'
import torch
gpu = torch.cuda.get_device_name(0) if torch.cuda.is_available() else "none"
backend = f"ROCm {torch.version.hip}" if torch.version.hip else f"CUDA {torch.version.cuda}"
print(f"torch {torch.__version__} ({backend}), GPU: {gpu}")
if torch.cuda.is_available():
    free, total = torch.cuda.mem_get_info()
    print(f"GPU memory: {total / 2**30:.0f} GB, bf16: {torch.cuda.get_device_capability()[0] >= 8}")
EOF
if [ "${ALLOW_CPU:-0}" != 1 ] && ! "$PY" -c "import torch, sys; sys.exit(0 if torch.cuda.is_available() else 1)"; then
  echo "No GPU visible to PyTorch. Check nvidia-smi (NVIDIA) or rocm-smi (AMD), and that the PyTorch build" >&2
  echo "matches the GPU: an AMD GPU needs a ROCm build of PyTorch, e.g. the one in AMD's ROCm images." >&2
  exit 1
fi

step "2/6 Download Wikipedia (Bangla: all; English: $EN_ARTICLES articles)"
if [ -s "$DATA/meta.json" ]; then echo "token files already built; skipping the download"; else
[ -s data/raw/wikipedia-bn/sources.json ] || "$PY" scripts/download_wikipedia.py --lang bn
[ -s data/raw/wikipedia-en/sources.json ] || "$PY" scripts/download_wikipedia.py --lang en --max-articles "$EN_ARTICLES"
fi

step "3/6 Tokenizer and token files"
[ -s "$DATA/meta.json" ] || "$PY" scripts/prepare.py pretrain \
  --input data/raw/wikipedia-bn data/raw/wikipedia-en --out "$DATA" --vocab-size 32768 --val-fraction 0.005

step "4/6 Train ($CONFIG -> $OUT)"
args=(--config "$CONFIG" --data "$DATA" --out "$OUT" --prompts data/sample/eval_prompts.txt)
[ -n "${MAX_STEPS:-}" ] && args+=(--max-steps "$MAX_STEPS")
[ "${COMPILE:-1}" = 0 ] && args+=(--no-compile)
[ -s "$OUT/ckpt.pt" ] && args+=(--resume)
"$PY" scripts/train.py "${args[@]}"

step "5/6 Samples from the best checkpoint"
{
  grep -v '^#' data/sample/eval_prompts.txt | while IFS= read -r p; do
    [ -n "$p" ] && "$PY" scripts/generate.py --model "$OUT/best" --prompt "$p" --seed 0 --max-new-tokens 80 2>/dev/null
    echo "----"
  done
} | tee "$OUT/final-samples.txt"

step "6/6 Test set and run report"
eval_args=(--model "$OUT/best")
[ -n "${EVAL_LIMIT:-}" ] && eval_args+=(--limit "$EVAL_LIMIT")
"$PY" scripts/evaluate.py "${eval_args[@]}"
mkdir -p "$OUT/report"
"$PY" scripts/report.py --run "$OUT" --name "$NAME" --config "$CONFIG" --data-name "$(basename "$DATA")" \
  --runs runs --save "$OUT/report"

tar -czf "$OUT-best.tar.gz" -C "$OUT" best log.jsonl samples.jsonl final-samples.txt report
"$PY" - "$OUT" <<'EOF'
import json, sys
best = json.load(open(f"{sys.argv[1]}/best/data_meta.json"))
evals = [json.loads(l) for l in open(f"{sys.argv[1]}/log.jsonl") if '"val_loss"' in l]
b = min(evals, key=lambda e: e["val_loss"])
print(f"\nbest held-out loss {b['val_loss']:.3f} (perplexity {b['val_ppl']:.0f}) at step {b['step']}; "
      f"word-count baseline {best['unigram_baseline_val_loss']:.3f}; 23M CPU check reached 6.125")
EOF
echo "Done. Download $OUT-best.tar.gz (the model, logs, samples, test-set results and run report) before"
echo "shutting the machine down. Commit $OUT/report/$NAME.json to qavor/runs/ so later runs compare with it."
