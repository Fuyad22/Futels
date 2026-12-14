#!/usr/bin/env bash
# One command for a fresh GPU machine: install, build the Wikipedia corpus, train small-110m,
# and write samples. Safe to run again: finished steps are skipped and training resumes from its
# last checkpoint (saved every 100 steps).
#
#   git clone https://github.com/Fuyad22/Futels.git && cd Futels/futels-lm
#   tmux new -s train            # so training survives a dropped SSH connection
#   bash scripts/gpu_run.sh 2>&1 | tee run.log
#
# Settings (environment variables):
#   CONFIG     model/training config      (default configs/small-110m-wiki.json)
#   OUT        output folder              (default out/<config name>)
#   MAX_STEPS  stop after this many steps (default: the config's max_steps)
#   EN_ARTICLES English Wikipedia articles to add (default 40000)
#   TIME_LIMIT minutes of training before saving and stopping; run again to continue (default: none)
#   ALLOW_CPU=1  run without a GPU (only for checking this script; training would take months)
set -euo pipefail

cd "$(dirname "$0")/.."
CONFIG=${CONFIG:-configs/small-110m-wiki.json}
NAME=$(basename "$CONFIG" .json)
OUT=${OUT:-out/$NAME}
DATA=data/tokens/wiki-bn-en
EN_ARTICLES=${EN_ARTICLES:-40000}
PY=${PYTHON:-python3}

step() { printf '\n=== %s ===\n' "$*"; }

step "1/5 Python environment"
if [ ! -x .venv/bin/python ]; then
  # --system-site-packages reuses a PyTorch that the GPU image already has, if it is new enough.
  "$PY" -m venv --system-site-packages .venv
fi
.venv/bin/python -m pip install -q --upgrade pip
.venv/bin/python -m pip install -q -r requirements.txt -r requirements-data.txt
PY=.venv/bin/python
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

step "2/5 Download Wikipedia (Bangla: all; English: $EN_ARTICLES articles)"
if [ -s "$DATA/meta.json" ]; then
  echo "token files already built; download not needed"
else
  [ -s data/raw/wikipedia-bn/sources.json ] || "$PY" scripts/download_wikipedia.py --lang bn
  [ -s data/raw/wikipedia-en/sources.json ] || "$PY" scripts/download_wikipedia.py --lang en --max-articles "$EN_ARTICLES"
fi

step "3/5 Tokenizer and token files"
[ -s "$DATA/meta.json" ] || "$PY" scripts/prepare.py pretrain \
  --input data/raw/wikipedia-bn data/raw/wikipedia-en --out "$DATA" --vocab-size 32768 --val-fraction 0.005

step "4/5 Train ($CONFIG -> $OUT)"
args=(--config "$CONFIG" --data "$DATA" --out "$OUT" --prompts data/sample/eval_prompts.txt)
[ -n "${MAX_STEPS:-}" ] && args+=(--max-steps "$MAX_STEPS")
[ -n "${TIME_LIMIT:-}" ] && args+=(--time-limit "$TIME_LIMIT")
[ -s "$OUT/ckpt.pt" ] && args+=(--resume)
"$PY" scripts/train.py "${args[@]}"

step "5/5 Samples from the best checkpoint"
{
  grep -v '^#' data/sample/eval_prompts.txt | while IFS= read -r p; do
    [ -n "$p" ] && "$PY" scripts/generate.py --model "$OUT/best" --prompt "$p" --seed 0 --max-new-tokens 80 2>/dev/null
    echo "----"
  done
} | tee "$OUT/final-samples.txt"

tar -czf "$OUT-best.tar.gz" -C "$OUT" best log.jsonl samples.jsonl final-samples.txt
"$PY" - "$OUT" <<'EOF'
import json, sys
best = json.load(open(f"{sys.argv[1]}/best/data_meta.json"))
evals = [json.loads(l) for l in open(f"{sys.argv[1]}/log.jsonl") if '"val_loss"' in l]
b = min(evals, key=lambda e: e["val_loss"])
print(f"\nbest held-out loss {b['val_loss']:.3f} (perplexity {b['val_ppl']:.0f}) at step {b['step']}; "
      f"word-count baseline {best['unigram_baseline_val_loss']:.3f}; 23M CPU check reached 6.125")
EOF
echo "Done. Download $OUT-best.tar.gz (the model, its logs and samples) before shutting the machine down."
