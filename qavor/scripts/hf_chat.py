"""Conversations for Hugging Face chat models (Track B: scripts/sft_lora.py and scripts/evaluate_hf.py).

A conversation is rendered with the model's own chat template (so the fine-tuned model works in any
server that uses that template), and the tokens of the assistant's replies are marked: training learns
only those, and the test measures only those.

Replies are found in the rendered text, not by rendering the conversation up to each reply: some
templates render the same reply differently depending on whether it is the last one (Qwen3.5 puts an
empty thinking block only before the last reply), so a shorter rendering is not always a prefix of the
full one.

The facts sheet about Futels goes first, as the system message (facts_text, with_system): the model reads
facts from it instead of having to remember them, and is taught to say so when a fact is not there.
"""

from __future__ import annotations

import re
from pathlib import Path

# Qwen3.x templates: plain replies without a thinking block. Other templates ignore the variable.
TEMPLATE_KW = {"enable_thinking": False}


def facts_text(path: str | Path, built_on: str | None, built_on_bn: str | None = None) -> str:
    """The facts sheet (data/chat-built-on/futels-facts.txt) with the base model's name filled in. It is sent as
    the system message: in training (scripts/sft_lora.py) as in scoring (scripts/evaluate_hf.py --facts)."""
    text = Path(path).read_text(encoding="utf-8").strip()
    for key, value in (("{base_bn}", built_on_bn), ("{base}", built_on)):
        if key in text:
            if not value:
                raise SystemExit(f"{path} names the base model ({key}): give --built-on and --built-on-bn")
            text = text.replace(key, value)
    left = re.findall(r"\{[a-z_]+\}", text)
    if left:
        raise SystemExit(f"{path}: unknown placeholders {sorted(set(left))}")
    return text


def with_system(messages: list[dict], system: str) -> list[dict]:
    """The conversation with system first (nothing changes if it is empty). A conversation that has its own system
    message ("Answer in Bangla.") keeps it, after the sheet, in the one system message templates allow."""
    if not system:
        return list(messages)
    if messages and messages[0]["role"] == "system":
        return [{"role": "system", "content": system + "\n\n" + messages[0]["content"]}] + list(messages[1:])
    return [{"role": "system", "content": system}] + list(messages)


def clean(messages: list[dict]) -> list[dict]:
    """Messages with surrounding whitespace removed (some templates trim it, and then a reply would
    not be found word for word in the rendered text)."""
    return [{"role": m["role"], "content": m["content"].strip()} for m in messages]


def end_marker(tok) -> str:
    """The text a template puts right after a reply to close it (Gemma 4: <turn|>, Qwen: <|im_end|>).
    Training includes it in the learned tokens, so the model learns to stop."""
    one = tok.apply_chat_template([{"role": "user", "content": "x"}, {"role": "assistant", "content": "QQQ"}],
                                  tokenize=False, **TEMPLATE_KW)
    return one.split("QQQ", 1)[1].split("\n", 1)[0].strip()


def encode_chat(tok, messages: list[dict], end: str, max_len: int | None = None):
    """(token ids, labels): labels are -100 except on the assistant's replies and the marker that ends
    each. None if a message is not found word for word in the rendered text, or nothing is left to learn."""
    messages = clean(messages)
    text = tok.apply_chat_template(messages, tokenize=False, **TEMPLATE_KW)
    spans, pos = [], 0
    for m in messages:  # in order, so a reply is never matched inside an earlier message
        start = text.find(m["content"], pos)
        if start < 0 or not m["content"]:
            return None
        stop = start + len(m["content"])
        if m["role"] == "assistant":
            if end and text.startswith(end, stop):
                stop += len(end)
            spans.append((start, stop))
        pos = stop
    enc = tok(text, add_special_tokens=False, return_offsets_mapping=True)
    ids = list(enc["input_ids"])
    labels = [t if any(s <= a < e for s, e in spans) else -100 for t, (a, _) in zip(ids, enc["offset_mapping"])]
    if max_len and len(ids) > max_len:
        ids, labels = ids[:max_len], labels[:max_len]
    if all(x == -100 for x in labels):
        return None
    return ids, labels


def prompt_ids(tok, messages: list[dict]) -> list[int]:
    """Token ids of a conversation followed by the start of the assistant's turn, to generate a reply."""
    text = tok.apply_chat_template(clean(messages), tokenize=False, add_generation_prompt=True, **TEMPLATE_KW)
    return list(tok(text, add_special_tokens=False)["input_ids"])


def stop_ids(tok, end: str) -> list[int]:
    """Token ids that end a reply: the template's end marker and the tokenizer's end of text."""
    ids = set()
    if tok.eos_token_id is not None:
        ids.add(tok.eos_token_id)
    if end:
        t = tok.convert_tokens_to_ids(end)
        if isinstance(t, int) and t != tok.unk_token_id:
            ids.add(t)
    return sorted(ids)
