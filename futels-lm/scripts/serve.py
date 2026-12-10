"""HTTP API for a Futels LM chat model, for the Futels AI app's server to call.

  python scripts/serve.py --model out/small-110m-wiki-chat/best --port 8000
  FUTELS_LM_API_KEY=... python scripts/serve.py --model ... --host 0.0.0.0

Endpoints:
  GET  /health   -> {"status": "ok", "model": ..., "parameters": ..., "context_length": ...}
  POST /v1/chat  <- {"messages": [{"role": "system"|"user"|"assistant", "content": "..."}],
                     "max_tokens": 200, "temperature": 0.7, "top_p": 0.95}
                 -> {"reply": "...", "tokens": 57, "model": "..."}

If FUTELS_LM_API_KEY is set, POST requests need "Authorization: Bearer <key>". Always set it when
the server is reachable from outside the machine. The browser should never call this directly:
the Futels AI app's own server calls it and keeps the key secret. Requests are answered one at a
time (the model runs one reply at a time); others wait in line.
"""

from __future__ import annotations

import argparse
import hmac
import json
import os
import sys
import threading
import time
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import torch

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from futels_lm import checkpoint  # noqa: E402
from futels_lm.chat import reply as chat_reply  # noqa: E402

MAX_BODY_BYTES = 64 * 1024
MAX_MESSAGES = 50
MAX_CONTENT_CHARS = 8000
MAX_NEW_TOKENS = 512
ROLES = {"system", "user", "assistant"}


class BadRequest(Exception):
    pass


def parse_chat_request(body: dict) -> dict:
    """Validates a /v1/chat body. Returns clean parameters or raises BadRequest."""
    if not isinstance(body, dict):
        raise BadRequest("the body must be a JSON object")
    msgs = body.get("messages")
    if not isinstance(msgs, list) or not msgs:
        raise BadRequest("'messages' must be a non-empty list")
    if len(msgs) > MAX_MESSAGES:
        raise BadRequest(f"at most {MAX_MESSAGES} messages")
    clean = []
    for i, m in enumerate(msgs):
        if not isinstance(m, dict) or m.get("role") not in ROLES or not isinstance(m.get("content"), str):
            raise BadRequest(f"messages[{i}] needs a role (system, user or assistant) and a string content")
        if m["role"] == "system" and i != 0:
            raise BadRequest("a system message may only come first")
        if not m["content"].strip():
            raise BadRequest(f"messages[{i}] is empty")
        if len(m["content"]) > MAX_CONTENT_CHARS:
            raise BadRequest(f"messages[{i}] is longer than {MAX_CONTENT_CHARS} characters")
        clean.append({"role": m["role"], "content": m["content"]})
    if clean[-1]["role"] != "user":
        raise BadRequest("the last message must be the user's")

    def number(name, default, lo, hi, kind):
        v = body.get(name, default)
        if isinstance(v, bool) or not isinstance(v, (int, float)) or (kind is int and v != int(v)):
            raise BadRequest(f"'{name}' must be a number")
        if not lo <= v <= hi:
            raise BadRequest(f"'{name}' must be between {lo} and {hi}")
        return kind(v)

    return {
        "messages": clean,
        "max_tokens": number("max_tokens", 200, 1, MAX_NEW_TOKENS, int),
        "temperature": number("temperature", 0.7, 0.0, 2.0, float),
        "top_p": number("top_p", 0.95, 0.05, 1.0, float),
    }


def make_handler(model, tok, model_name: str, device: str, api_key: str | None):
    lock = threading.Lock()

    class Handler(BaseHTTPRequestHandler):
        server_version = "FutelsLM"
        sys_version = ""

        def send_json(self, status: int, payload: dict) -> None:
            data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(data)

        def error(self, status: HTTPStatus, message: str) -> None:
            self.send_json(status, {"error": message})

        def do_GET(self):
            if self.path == "/health":
                self.send_json(200, {"status": "ok", "model": model_name, "parameters": model.num_params(),
                                     "context_length": model.cfg.context_length})
            else:
                self.error(HTTPStatus.NOT_FOUND, "not found")

        def do_POST(self):
            if self.path != "/v1/chat":
                return self.error(HTTPStatus.NOT_FOUND, "not found")
            if api_key:
                given = self.headers.get("Authorization", "")
                if not hmac.compare_digest(given.encode(), f"Bearer {api_key}".encode()):
                    return self.error(HTTPStatus.UNAUTHORIZED, "missing or wrong API key")
            try:
                length = int(self.headers.get("Content-Length", ""))
            except ValueError:
                return self.error(HTTPStatus.LENGTH_REQUIRED, "Content-Length is required")
            if length > MAX_BODY_BYTES:
                return self.error(HTTPStatus.REQUEST_ENTITY_TOO_LARGE, f"the body is larger than {MAX_BODY_BYTES} bytes")
            try:
                req = parse_chat_request(json.loads(self.rfile.read(length) or b"null"))
            except json.JSONDecodeError:
                return self.error(HTTPStatus.BAD_REQUEST, "the body is not valid JSON")
            except BadRequest as e:
                return self.error(HTTPStatus.BAD_REQUEST, str(e))
            t0 = time.time()
            try:
                with lock:
                    text, n = chat_reply(model, tok, req["messages"], req["max_tokens"], req["temperature"],
                                         50, req["top_p"], device)
            except Exception as e:  # never leak a stack trace to the caller
                self.log_error("generation failed: %r", e)
                return self.error(HTTPStatus.INTERNAL_SERVER_ERROR, "the model failed to answer")
            self.send_json(200, {"reply": text, "tokens": n, "model": model_name})
            self.log_message("chat: %d messages -> %d tokens in %.1fs", len(req["messages"]), n, time.time() - t0)

        def log_message(self, fmt, *args):  # no request bodies in the log
            sys.stderr.write(f"{self.log_date_time_string()} {fmt % args}\n")

    return Handler


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--model", required=True, help="model folder (ckpt.pt + tokenizer.json)")
    ap.add_argument("--host", default="127.0.0.1", help="use 0.0.0.0 to accept connections from other machines")
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    ap.add_argument("--threads", type=int, default=0, help="CPU threads for the model (0 = PyTorch's default)")
    args = ap.parse_args()

    api_key = os.environ.get("FUTELS_LM_API_KEY") or None
    if args.host not in ("127.0.0.1", "localhost", "::1") and not api_key:
        print("warning: listening beyond this machine without FUTELS_LM_API_KEY; anyone who can reach "
              "the port can use the model", file=sys.stderr)
    if args.threads:
        torch.set_num_threads(args.threads)
    model, tok, state = checkpoint.load(args.model, args.device)
    model.eval()
    name = f"futels-lm-{model.num_params() / 1e6:.0f}m-step{state['step']}"
    server = ThreadingHTTPServer((args.host, args.port), make_handler(model, tok, name, args.device, api_key))
    print(f"serving {name} on http://{args.host}:{args.port} (API key {'on' if api_key else 'off'})", file=sys.stderr)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
