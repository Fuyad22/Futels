#!/usr/bin/env bash
# End-to-end check of the whole pipeline on CPU in a few minutes, on a tiny model:
# corpus -> tokenizer -> pretrain -> chat fine-tune -> generate -> test set -> run report -> API.
# It proves the scripts work together, not that the model is good. CI runs it on every change.
#
#   bash scripts/smoke.sh            # or: make smoke
set -euo pipefail
cd "$(dirname "$0")/.."
PY=${PYTHON:-python3}
W=${SMOKE_DIR:-out/smoke}
PORT=${SMOKE_PORT:-8765}
step() { printf '\n=== smoke: %s ===\n' "$*"; }

rm -rf "$W"
mkdir -p "$W/raw"

step "corpus (sentences from the website)"
"$PY" scripts/extract_site_text.py --out "$W/raw/site.jsonl"

step "tokenizer and token files"
"$PY" scripts/prepare.py pretrain --input "$W/raw" --out "$W/tokens" --vocab-size 1024 --val-fraction 0.1

step "pretrain (40 steps)"
"$PY" scripts/train.py --config configs/tiny-cpu.json --data "$W/tokens" --out "$W/base" \
  --max-steps 40 --device cpu --prompts data/sample/eval_prompts.txt
test -s "$W/base/best/ckpt.pt" && test -s "$W/base/samples.jsonl"

step "chat fine-tune (20 steps)"
"$PY" scripts/prepare.py chat --input data/sample/chat.jsonl --out "$W/chat-tokens" \
  --tokenizer "$W/base/best/tokenizer.json" --min-val-tokens 600
"$PY" scripts/train.py --config configs/tiny-cpu-sft.json --data "$W/chat-tokens" --init "$W/base/best" \
  --out "$W/chat" --max-steps 20 --device cpu
test -s "$W/chat/best/ckpt.pt"

step "generate"
"$PY" scripts/generate.py --model "$W/base/best" --prompt "Futels" --seed 0 --max-new-tokens 20 --device cpu

step "test set (first 6 tasks) and run report"
"$PY" scripts/evaluate.py --model "$W/chat/best" --limit 6 --max-new-tokens 30 --device cpu
test -s "$W/chat/best/eval-summary.json"
"$PY" scripts/report.py --run "$W/chat" --name smoke-chat --data-name smoke --runs "$W/runs" --save "$W/runs"
test -s "$W/runs/smoke-chat.json"

step "API server"
QAVOR_API_KEY=smoke-key "$PY" scripts/serve.py --model "$W/chat/best" --port "$PORT" --device cpu &
SERVER=$!
trap 'kill $SERVER 2>/dev/null || true' EXIT
for _ in $(seq 60); do curl -fs "http://127.0.0.1:$PORT/health" >/dev/null 2>&1 && break; sleep 1; done
curl -fsS "http://127.0.0.1:$PORT/health"; echo
code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "http://127.0.0.1:$PORT/v1/chat" \
  -H "Content-Type: application/json" -d '{"messages":[{"role":"user","content":"hi"}]}')
[ "$code" = 401 ] || { echo "expected 401 without the key, got $code" >&2; exit 1; }
curl -fsS -X POST "http://127.0.0.1:$PORT/v1/chat" -H "Authorization: Bearer smoke-key" \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Futels AI কী করে?"}],"max_tokens":20}'; echo

step "all passed"
