"""Use a trained model.

Continue a piece of text (base model):
  python scripts/generate.py --model out/tiny --prompt "Futels AI"

Chat (fine-tuned model); with no --prompt it asks questions in a loop:
  python scripts/generate.py --model out/tiny-chat --chat
  python scripts/generate.py --model out/tiny-chat --chat --prompt "Futels কী?"
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

import torch

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from futels_lm import checkpoint  # noqa: E402
from futels_lm.tokenizer import normalize  # noqa: E402


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--model", required=True, help="folder with ckpt.pt and tokenizer.json")
    ap.add_argument("--prompt", default=None)
    ap.add_argument("--chat", action="store_true", help="use the chat format")
    ap.add_argument("--system", default=None, help="optional system message (chat only)")
    ap.add_argument("--max-new-tokens", type=int, default=150)
    ap.add_argument("--temperature", type=float, default=0.7)
    ap.add_argument("--top-k", type=int, default=50)
    ap.add_argument("--top-p", type=float, default=0.95)
    ap.add_argument("--samples", type=int, default=1)
    ap.add_argument("--seed", type=int, default=None)
    ap.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    args = ap.parse_args()

    if args.seed is not None:
        torch.manual_seed(args.seed)
    model, tok, state = checkpoint.load(args.model, args.device)
    print(f"[{args.model}: {model.num_params() / 1e6:.1f}M parameters, step {state['step']}]", file=sys.stderr)

    ctx = model.cfg.context_length
    max_new = min(args.max_new_tokens, ctx - 1)

    def run(ids: list[int], stop: set[int]) -> str:
        ids = ids[-(ctx - max_new):]  # leave room for the reply
        x = torch.tensor([ids], dtype=torch.long, device=args.device)
        y = model.generate(x, max_new, args.temperature, args.top_k, args.top_p, stop)
        return tok.decode(y[0, len(ids):].tolist())

    def chat_prompt(history: list[dict]) -> list[int]:
        # Forget the oldest turns (keeping the system message) until the reply has room.
        system = [m for m in history[:1] if m["role"] == "system"]
        turns = history[len(system):]
        while True:
            ids = tok.prompt_ids(system + turns)
            if len(ids) <= ctx - max_new or len(turns) <= 1:
                return ids
            turns = turns[2:] if len(turns) > 2 else turns[1:]

    if not args.chat:
        prompt = normalize(args.prompt or "")
        ids = tok.encode(prompt) or [tok.eot_id]
        for i in range(args.samples):
            print(prompt + run(ids, {tok.eot_id}).rstrip())  # keep the space after the prompt
            if i + 1 < args.samples:
                print("-" * 40)
        return

    history: list[dict] = [{"role": "system", "content": args.system}] if args.system else []
    questions = [args.prompt] if args.prompt else None
    while True:
        if questions is not None:
            if not questions:
                break
            q = questions.pop(0)
            print(f"> {q}")
        else:
            try:
                q = input("> ").strip()
            except EOFError:
                break
            if not q:
                continue
        history.append({"role": "user", "content": q})
        reply = run(chat_prompt(history), {tok.end_id, tok.eot_id}).strip()
        print(reply)
        history.append({"role": "assistant", "content": reply})


if __name__ == "__main__":
    main()
