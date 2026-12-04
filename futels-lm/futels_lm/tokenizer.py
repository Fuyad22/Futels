"""Byte-level BPE tokenizer for Bangla and English, trained on our own text.

Byte-level means any string can be encoded (no unknown tokens) and decoding gives back exactly
the text that was encoded, after Unicode NFC normalisation. NFC is applied the same way when
training the tokenizer, when preparing data and when chatting, so the same Bangla word always
becomes the same tokens.

The pre-tokenizer keeps Bangla vowel signs, hasanta and the zero-width joiners used in conjuncts
inside the word (the GPT-2 pattern splits them off because they are not "letters").
"""

from __future__ import annotations

import unicodedata
from pathlib import Path
from typing import Iterable, Iterator

from tokenizers import Regex, Tokenizer, decoders, models, normalizers, pre_tokenizers, trainers

EOT = "<|endoftext|>"
SYSTEM = "<|system|>"
USER = "<|user|>"
ASSISTANT = "<|assistant|>"
END = "<|end|>"
PAD = "<|pad|>"
SPECIAL_TOKENS = [EOT, SYSTEM, USER, ASSISTANT, END, PAD]

WORD = r"[\p{L}\p{M}‌‍]"
SPLIT_PATTERN = (
    rf" ?{WORD}+"  # words, Bangla ones with their vowel signs and joiners
    r"| ?\p{N}{1,3}"  # numbers in groups of up to three digits (Bangla digits too)
    rf"| ?[^\s\p{{L}}\p{{M}}\p{{N}}‌‍]+"  # punctuation such as । , ? ৳
    r"|\s+(?!\S)|\s+"
)


def normalize(text: str) -> str:
    return unicodedata.normalize("NFC", text)


def _new_tokenizer() -> Tokenizer:
    tok = Tokenizer(models.BPE())
    tok.normalizer = normalizers.NFC()
    tok.pre_tokenizer = pre_tokenizers.Sequence(
        [
            pre_tokenizers.Split(Regex(SPLIT_PATTERN), behavior="isolated"),
            pre_tokenizers.ByteLevel(add_prefix_space=False, use_regex=False),
        ]
    )
    tok.decoder = decoders.ByteLevel()
    return tok


def train_tokenizer(texts: Iterable[str], vocab_size: int, out_path: str | Path) -> "FutelsTokenizer":
    tok = _new_tokenizer()
    trainer = trainers.BpeTrainer(
        vocab_size=vocab_size,
        min_frequency=2,
        special_tokens=SPECIAL_TOKENS,
        initial_alphabet=pre_tokenizers.ByteLevel.alphabet(),
        show_progress=False,
    )
    tok.train_from_iterator(texts, trainer=trainer)
    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    tok.save(str(out_path))
    return FutelsTokenizer(out_path)


class FutelsTokenizer:
    def __init__(self, path: str | Path) -> None:
        self.tok = Tokenizer.from_file(str(path))
        # Text that merely looks like "<|end|>" (e.g. typed by a user) is encoded as ordinary text;
        # control tokens are only ever inserted by chat_ids()/prompt_ids() and prepare.py.
        self.tok.encode_special_tokens = True
        self.special = {t: self.tok.token_to_id(t) for t in SPECIAL_TOKENS}
        missing = [t for t, i in self.special.items() if i is None]
        if missing:
            raise ValueError(f"tokenizer at {path} is missing special tokens {missing}")
        self.eot_id = self.special[EOT]
        self.end_id = self.special[END]

    @property
    def vocab_size(self) -> int:
        return self.tok.get_vocab_size()

    def encode(self, text: str) -> list[int]:
        """Encodes plain text. Special-token strings inside text are encoded as ordinary text."""
        return self.tok.encode(text, add_special_tokens=False).ids if text else []

    def encode_batch(self, texts: list[str]) -> list[list[int]]:
        return [e.ids for e in self.tok.encode_batch(texts, add_special_tokens=False)]

    def decode(self, ids: Iterable[int], skip_special: bool = True) -> str:
        return self.tok.decode(list(ids), skip_special_tokens=skip_special)

    def chat_ids(self, messages: list[dict]) -> tuple[list[int], list[int]]:
        """Turns [{"role": "user"|"assistant"|"system", "content": ...}] into token ids and a mask
        that is 1 on the tokens the model should learn to write (assistant replies and their <|end|>).

        Format: <|system|>text<|end|><|user|>text<|end|><|assistant|>text<|end|>...
        """
        role_token = {"system": SYSTEM, "user": USER, "assistant": ASSISTANT}
        ids: list[int] = []
        mask: list[int] = []
        for m in messages:
            role = m["role"]
            if role not in role_token:
                raise ValueError(f"unknown role {role!r}")
            body = self.encode(normalize(m["content"].strip())) + [self.end_id]
            ids.append(self.special[role_token[role]])
            mask.append(0)
            ids.extend(body)
            mask.extend([1 if role == "assistant" else 0] * len(body))
        return ids, mask

    def prompt_ids(self, messages: list[dict]) -> list[int]:
        """Ids for a conversation so far, ending with <|assistant|> so the model writes the reply."""
        ids, _ = self.chat_ids(messages)
        return ids + [self.special[ASSISTANT]]


def read_text_files(paths: Iterable[Path]) -> Iterator[str]:
    """Yields NFC-normalised documents. .txt/.md files are one document each; .jsonl files hold one
    {"text": ...} document per line."""
    import json

    for p in paths:
        if p.suffix == ".jsonl":
            with p.open(encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if line:
                        text = json.loads(line).get("text", "")
                        if text.strip():
                            yield normalize(text)
        else:
            text = p.read_text(encoding="utf-8", errors="replace")
            if text.strip():
                yield normalize(text)
