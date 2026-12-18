# Runs scripts/serve.py with a trained model on a CPU server.
#
#   docker build -t qavor .
#   docker run -p 8000:8000 -e QAVOR_API_KEY=<secret> -v /path/to/model:/model:ro qavor
#
# /model must hold ckpt.pt and tokenizer.json (e.g. the best/ folder from training). The model is
# mounted, not copied in, so the image stays small and a new model needs no rebuild.
FROM python:3.12-slim

# The tested versions (requirements.lock), with the CPU-only PyTorch build (much smaller than CUDA).
COPY requirements.lock /tmp/requirements.lock
RUN pip install --no-cache-dir "$(grep '^torch==' /tmp/requirements.lock)" --index-url https://download.pytorch.org/whl/cpu \
 && pip install --no-cache-dir $(grep -E '^(tokenizers|numpy)==' /tmp/requirements.lock)

WORKDIR /app
COPY qavor/ qavor/
COPY scripts/serve.py scripts/serve.py

RUN useradd --system --uid 10001 qavor
USER qavor

EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health')"
CMD ["python", "scripts/serve.py", "--model", "/model", "--host", "0.0.0.0", "--port", "8000"]
