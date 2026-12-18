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
  # The tested versions (requirements.lock); a PyTorch already in the image is kept if it matches.
  if [ -n "${TORCH_INDEX:-}" ]; then
    .venv/bin/python -m pip install -q "$(grep '^torch==' requirements.lock)" --index-url "$TORCH_INDEX"
  fi
  .venv/bin/python -m pip install -q -r requirements.lock
  PY=.venv/bin/python
fi
"$PY" - <<'EOF'
import torch
gpu = torch.cuda.get_device_name(0) if torch.cuda.is_available() else "none"
print(f"torch {torch.__version__}, GPU: {gpu}")
if torch.cuda.is_available():
    free, total = torch.cuda.mem_get_info()
    print(f"GPU memory: {total / 2**30:.0f} GB, bf16: {torch.cuda.is_bf16_supported()}")
EOF
if [ "${ALLOW_CPU:-0}" != 1 ] && ! "$PY" -c "import torch, sys; sys.exit(0 if torch.cuda.is_available() else 1)"; then
  echo "No GPU visible to PyTorch. Check nvidia-smi and that the PyTorch build matches the CUDA driver." >&2
  exit 1
fi

step "2/6 Download Wikipedia (Bangla: all; English: $EN_ARTICLES articles)"
[ -s data/raw/wikipedia-bn/sources.json ] || "$PY" scripts/download_wikipedia.py --lang bn
[ -s data/raw/wikipedia-en/sources.json ] || "$PY" scripts/download_wikipedia.py --lang en --max-articles "$EN_ARTICLES"

step "3/6 Tokenizer and token files"
[ -s "$DATA/meta.json" ] || "$PY" scripts/prepare.py pretrain \
  --input data/raw/wikipedia-bn data/raw/wikipedia-en --out "$DATA" --vocab-size 32768 --val-fraction 0.005

step "4/6 Train ($CONFIG -> $OUT)"
args=(--config "$CONFIG" --data "$DATA" --out "$OUT" --prompts data/sample/eval_prompts.txt)
[ -n "${MAX_STEPS:-}" ] && args+=(--max-steps "$MAX_STEPS")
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
