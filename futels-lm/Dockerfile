# Runs scripts/serve.py with a trained model on a CPU server.
#
#   docker build -t futels-lm .
#   docker run -p 8000:8000 -e FUTELS_LM_API_KEY=<secret> -v /path/to/model:/model:ro futels-lm
#
# /model must hold ckpt.pt and tokenizer.json (e.g. the best/ folder from training). The model is
# mounted, not copied in, so the image stays small and a new model needs no rebuild.
FROM python:3.12-slim

# CPU-only PyTorch (much smaller than the default CUDA build).
RUN pip install --no-cache-dir "torch>=2.15.0" --index-url https://download.pytorch.org/whl/cpu \
 && pip install --no-cache-dir "tokenizers>=0.20" "numpy>=1.26"

WORKDIR /app
COPY futels_lm/ futels_lm/
COPY scripts/serve.py scripts/serve.py

RUN useradd --system --uid 10001 futels
USER futels

EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health')"
CMD ["python", "scripts/serve.py", "--model", "/model", "--host", "0.0.0.0", "--port", "8000"]
