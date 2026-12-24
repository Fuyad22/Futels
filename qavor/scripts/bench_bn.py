"""Bangla benchmark: Qavor next to international open models, every model measured the same way.

  python scripts/bench_bn.py --out runs/bench/2026-12-22.json \
      --model "Qavor Mini 2=qavor:out/mini-350m-tpu/best" --model Qwen/Qwen3.5-0.8B-Base --model google/gemma-4-E2B
  python scripts/bench_bn.py --out out/scores/bench.json --tasks bpb,belebele,mmlu,flores \
      --model "Gemma 4 E4B-it=google/gemma-4-E4B-it@float16" \
      --model "Futels AI=google/gemma-4-E4B-it+out/futels-ai-lora/adapter@float16"

A model is a Hugging Face model name, a folder in the Hugging Face format (scripts/export_hf.py makes
one from Qavor), or qavor:<folder> for a Qavor model folder as training writes it. Put LABEL= in front
to name it in the results, and +ADAPTER after the name to put a LoRA adapter on top (the adapter/
folder scripts/sft_lora.py writes; it is merged into the weights, so the model runs as fast as without).
After @ come options, comma-separated: a number format (float32, bfloat16 or float16), and chat or raw
for how translation is asked (flores, below), e.g. google/gemma-4-E2B@float32. Without a number format
a GPU runs the model in float16, and if float16 overflows (it gives infinite or NaN outputs, as some
models do) the model is loaded again in float32.

Tests, each in Bangla and in English (to see each model's gap between the two):
  bpb        bits per byte on held-out web text: how well the model predicts real text, per UTF-8 byte,
             so models with different tokenizers compare fairly (lower is better). Bangla: the first
             documents of FineWeb-2's test split. English: FineWeb-Edu documents from a file that
             Qavor's data pipeline never trains on. Each document is cut to its first 2,000 characters.
  belebele   reading comprehension: multiple-choice questions on short passages (Meta's Belebele,
             CC BY-SA 4.0, 900 per language). The model picks the answer letter. Chance is 25%.
  belebele_cloze  the same questions, but the model scores each answer's text (per byte) instead of a
             letter: a fairer test for small base models that have not learnt the letter format.
  mmlu       general knowledge: Global-MMLU-Lite (Cohere, Apache 2.0), 400 questions per language,
             5 worked examples first (5-shot), the model picks the letter. Chance is 25%.
  flores     translation (Meta's FLORES-200, CC BY-SA 4.0): flores_bn is English into Bangla, flores_en
             Bangla into English, on the devtest split's first --limit sentences (all 1,012 without it),
             scored with chrF++ (sacrebleu; 0 to 100, higher is better). Chat models (with a chat template
             and an adapter, or a name with -it, Instruct or Chat, or the chat option) are asked in their
             own chat format: "Translate this English text into Bangla. Reply with the translation only."
             Other models (and the raw option) see three example pairs from the dev split and go on from
             there. Greedy; a reply may be up to 1.5 times as long as the reference (+16 tokens). Kept: the
             first line, without a heading such as "Here is the translation:" or a label such as
             "Translation:" (a note after the translation is dropped). Not in the default --tasks.
Also recorded: characters per token in each language (how compactly each tokenizer writes it; higher
means cheaper and faster replies), the parameter count and the number format used.
"""

from __future__ import annotations

import argparse
import gc
import json
import math
import re
import sys
import time
from pathlib import Path

import numpy as np
import torch

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
sys.path.insert(0, str(Path(__file__).resolve().parent))  # hf_chat, web_tokens

BN_WEB = ("HuggingFaceFW/fineweb-2", "data/ben_Beng/test/000_00000.parquet")
EN_WEB = ("HuggingFaceFW/fineweb-edu", "sample/10BT/013_00000.parquet")  # kept out of Qavor's training
DOC_CHARS = 2000
TASKS = ["bpb", "belebele", "belebele_cloze", "mmlu", "flores"]
DEFAULT_TASKS = ["bpb", "belebele", "belebele_cloze", "mmlu"]
LETTERS = ["A", "B", "C", "D"]
FLORES_URL = "https://dl.fbaipublicfiles.com/nllb/flores200_dataset.tar.gz"  # Meta's own copy: no sign-in
FLORES_CODE = {"bn": "ben_Beng", "en": "eng_Latn"}
FLORES_SHOTS = 3
LANG_NAME = {"bn": "Bangla", "en": "English"}
CHAT_NAME = re.compile(r"(?i)(-it|instruct|chat)(?![a-z])")
THINK = re.compile(r"<think>.*?</think>", re.S)
PROBE = ("আমার সোনার বাংলা, আমি তোমায় ভালোবাসি। চিরদিন তোমার আকাশ, তোমার বাতাস, আমার প্রাণে বাজায় বাঁশি। "
         "The quick brown fox jumps over the lazy dog, and then it runs back home. ") * 4


# --- data --------------------------------------------------------------------------------------------

def web_docs(repo: str, path: str, n: int) -> list[str]:
    from web_tokens import stream_texts

    docs = []
    for t in stream_texts(repo, path):
        t = t.strip()
        if len(t) > DOC_CHARS:
            cut = t.rfind(" ", 0, DOC_CHARS)
            t = t[: cut if cut > DOC_CHARS // 2 else DOC_CHARS]
        docs.append(t)
        if len(docs) >= n:
            break
    return docs


def belebele(lang: str) -> list[dict]:
    from huggingface_hub import hf_hub_download

    code = {"bn": "ben_Beng", "en": "eng_Latn"}[lang]
    path = hf_hub_download("facebook/belebele", f"data/{code}.jsonl", repo_type="dataset")
    rows = [json.loads(line) for line in open(path, encoding="utf-8") if line.strip()]
    return [{"passage": r["flores_passage"], "question": r["question"],
             "options": [r[f"mc_answer{i}"] for i in range(1, 5)], "answer": int(r["correct_answer_num"]) - 1}
            for r in rows]


def global_mmlu(lang: str, split: str) -> list[dict]:
    import pyarrow.parquet as pq
    from huggingface_hub import hf_hub_download

    path = hf_hub_download("CohereLabs/Global-MMLU-Lite", f"{lang}/{split}-00000-of-00001.parquet",
                           repo_type="dataset")
    rows = pq.read_table(path).to_pylist()
    return [{"question": r["question"], "options": [r[f"option_{c}"] for c in "abcd"],
             "answer": "ABCD".index(r["answer"].strip().upper())} for r in rows]


def flores(split: str, archive: str | Path | None = None) -> dict[str, list[str]]:
    """FLORES-200 sentences of one split ("dev" or "devtest"), line for line the same sentences in each
    language: {"bn": [...], "en": [...]}. The archive (26 MB) is downloaded once into ~/.cache/qavor."""
    import tarfile
    import urllib.request

    if archive is None:
        archive = Path.home() / ".cache" / "qavor" / "flores200_dataset.tar.gz"
        if not archive.exists():
            archive.parent.mkdir(parents=True, exist_ok=True)
            part = archive.with_name(archive.name + ".part")
            urllib.request.urlretrieve(FLORES_URL, part)
            part.replace(archive)
    out = {}
    with tarfile.open(archive) as tar:
        names = tar.getnames()
        for lang, code in FLORES_CODE.items():
            want = f"/{split}/{code}.{split}"
            member = next((n for n in names if n.endswith(want)), None)
            if member is None:
                raise FileNotFoundError(f"{want} is not in {archive}")
            out[lang] = tar.extractfile(member).read().decode("utf-8").splitlines()
    if len(out["bn"]) != len(out["en"]):
        raise ValueError(f"FLORES {split}: {len(out['bn'])} Bangla and {len(out['en'])} English sentences")
    return out


# --- models ------------------------------------------------------------------------------------------

def torch_dtype(dtype: str, cuda: bool) -> torch.dtype:
    return getattr(torch, dtype) if dtype != "auto" else (torch.float16 if cuda else torch.float32)


class Model:
    max_len: int
    prefix: int  # token every sequence starts with (beginning of text)
    vocab: int
    n_params: int
    dtype: str
    chat = False  # asked in its chat format (translation), not with examples to go on from

    def encode(self, text: str) -> list[int]:
        raise NotImplementedError

    def logits(self, ids: torch.Tensor, mask: torch.Tensor, last_only: bool = False) -> torch.Tensor:
        raise NotImplementedError

    def generate(self, prompts: list[list[int]], max_new: int) -> list[str]:
        """Greedy continuations of a batch of prompts (token ids): a chat model's reply ends with its
        turn, a base model's at the end of the line."""
        raise NotImplementedError

    def release(self) -> None:
        del self.model
        gc.collect()
        if torch.cuda.is_available():
            torch.cuda.empty_cache()


class HFModel(Model):
    def __init__(self, name: str, dtype: str, adapter: str | None = None, mode: str = "") -> None:
        from transformers import AutoModelForCausalLM, AutoTokenizer

        self.tok = AutoTokenizer.from_pretrained(adapter or name)  # an adapter keeps the tokenizer it learnt with
        cuda = torch.cuda.is_available()
        td = torch_dtype(dtype, cuda)
        kwargs = {"device_map": "auto"} if cuda else {}
        try:
            self.model = AutoModelForCausalLM.from_pretrained(name, dtype=td, **kwargs)
        except ValueError:
            # Models that also read images may only register as image-text-to-text;
            # given text alone they work as ordinary language models.
            from transformers import AutoModelForImageTextToText

            self.model = AutoModelForImageTextToText.from_pretrained(name, dtype=td, **kwargs)
        if adapter:
            from peft import PeftModel

            self.model = PeftModel.from_pretrained(self.model, adapter).merge_and_unload()
        self.model.eval()
        has_template = bool(getattr(self.tok, "chat_template", None))
        if mode == "chat" and not has_template:
            raise ValueError("the chat option needs a tokenizer with a chat template")
        looks_chat = bool(adapter) or CHAT_NAME.search(name) is not None
        self.chat = mode == "chat" or (mode != "raw" and looks_chat and has_template)
        cfg = self.model.config
        text_cfg = getattr(cfg, "text_config", None) or cfg
        self.max_len = int(min(getattr(text_cfg, "max_position_embeddings", 4096) or 4096, 4096))
        self.vocab = int(getattr(text_cfg, "vocab_size", len(self.tok)))
        bos = self.tok.bos_token_id
        self.prefix = bos if bos is not None else self.tok.eos_token_id
        self.device = next(self.model.parameters()).device
        # The language model's own parameters, without any image or audio encoder that comes with it.
        self.n_params = sum(p.numel() for n, p in self.model.named_parameters()
                            if not re.search(r"vision|visual|audio|multi_modal|mm_projector", n))
        self.dtype = str(td).replace("torch.", "")

    def encode(self, text: str) -> list[int]:
        return self.tok(text, add_special_tokens=False).input_ids

    def logits(self, ids, mask, last_only=False):
        ids, mask = ids.to(self.device), mask.to(self.device)
        if last_only:
            try:
                return self.model(input_ids=ids, attention_mask=mask, logits_to_keep=1).logits
            except TypeError:  # an older model class without logits_to_keep
                pass
        return self.model(input_ids=ids, attention_mask=mask).logits

    @torch.no_grad()
    def generate(self, prompts, max_new):
        import hf_chat

        pad = self.tok.pad_token_id if self.tok.pad_token_id is not None else self.tok.eos_token_id
        n = max(len(p) for p in prompts)
        ids = torch.full((len(prompts), n), pad, dtype=torch.long)
        mask = torch.zeros((len(prompts), n), dtype=torch.long)
        for r, p in enumerate(prompts):  # padded on the left, so every reply starts right after its prompt
            ids[r, n - len(p):], mask[r, n - len(p):] = torch.tensor(p), 1
        if self.chat:
            stops, extra = hf_chat.stop_ids(self.tok, hf_chat.end_marker(self.tok)), {}
        else:
            stops = [t for t in [self.tok.eos_token_id] if t is not None]
            extra = {"stop_strings": ["\n"], "tokenizer": self.tok}
        gen = self.model.generate(input_ids=ids.to(self.device), attention_mask=mask.to(self.device),
                                  max_new_tokens=max_new, do_sample=False, eos_token_id=stops or None,
                                  pad_token_id=pad, **extra)
        return [self.tok.decode(g[n:].tolist(), skip_special_tokens=True) for g in gen]


class QavorModel(Model):
    def __init__(self, path: str, dtype: str) -> None:
        from qavor import checkpoint

        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.model, self.tok, _ = checkpoint.load(path, self.device)
        td = torch_dtype(dtype, self.device == "cuda")
        self.model.to(td).eval()
        self.max_len = self.model.cfg.context_length
        self.vocab = self.model.cfg.vocab_size
        self.prefix = self.tok.eot_id
        self.n_params = self.model.num_params()
        self.dtype = str(td).replace("torch.", "")

    def encode(self, text: str) -> list[int]:
        return self.tok.encode(text)

    def logits(self, ids, mask, last_only=False):
        out = self.model(ids.to(self.device))[0]
        return out[:, -1:] if last_only else out

    @torch.no_grad()
    def generate(self, prompts, max_new):
        stops = {self.tok.eot_id, self.tok.end_id}
        newline = self.tok.encode("\n")
        if len(newline) == 1:
            stops.add(newline[0])
        out = []
        for p in prompts:  # one at a time: Qavor's own generate takes a batch of one
            x = torch.tensor([p[-(self.max_len - max_new):]], device=self.device)
            y = self.model.generate(x, max_new, temperature=0.0, stop_ids=stops)
            out.append(self.tok.decode(y[0, x.size(1):].tolist()))
        return out


def finite_outputs(m: Model) -> bool:
    ids = torch.tensor([[m.prefix] + m.encode(PROBE)[: m.max_len - 1]])
    with torch.no_grad():
        return bool(torch.isfinite(m.logits(ids, torch.ones_like(ids)).float()).all())


def parse_spec(spec: str) -> tuple[str, str, str | None, str, str]:
    """'LABEL=NAME+ADAPTER@OPTIONS' -> (label, name, adapter, dtype, mode); all but NAME are optional.
    OPTIONS: a number format and/or chat or raw, comma-separated."""
    label = None
    m = re.match(r"^([^/:@=+]+)=(.+)$", spec)
    if m:
        label, spec = m.group(1).strip(), m.group(2)
    rest, _, opts = spec.partition("@")
    name, _, adapter = rest.partition("+")
    dtype = mode = ""
    for o in (x.strip() for x in opts.split(",")):
        if o in ("chat", "raw"):
            mode = o
        elif o:
            dtype = o
    return label or spec, name, adapter or None, dtype, mode


def load_model(name: str, dtype: str, adapter: str | None = None, mode: str = "") -> Model:
    if name.startswith("qavor:"):
        if adapter or mode == "chat":
            raise ValueError("a Qavor model takes no adapter or chat option here")
        make = lambda d: QavorModel(name[len("qavor:"):], d)  # noqa: E731
    else:
        make = lambda d: HFModel(name, d, adapter, mode)  # noqa: E731
    m = make(dtype or "auto")
    if finite_outputs(m):
        return m
    if dtype:  # the number format was chosen: report the problem instead of switching
        raise FloatingPointError(f"{m.dtype} overflows on this model (infinite or NaN outputs)")
    print(f"   {m.dtype} overflows on this model (infinite or NaN outputs): loading it again in float32", flush=True)
    m.release()
    m = make("float32")
    if not finite_outputs(m):
        raise FloatingPointError("infinite or NaN outputs even in float32")
    return m


# --- scoring -----------------------------------------------------------------------------------------

def check_finite(x: torch.Tensor, m: Model) -> torch.Tensor:
    if not torch.isfinite(x).all():
        raise FloatingPointError(f"infinite or NaN log-probabilities in {m.dtype}")
    return x


@torch.no_grad()
def token_logprobs(m: Model, seqs: list[list[int]]) -> list[np.ndarray]:
    """For each sequence, log p(token_i | tokens before it) for i >= 1. Sequences longer than the model's
    context lose tokens from the left (after the first)."""
    seqs = [s if len(s) <= m.max_len else [s[0]] + s[-(m.max_len - 1):] for s in seqs]
    budget = max(256, int(3e8 / max(m.vocab, 1)))  # tokens per batch, so the logits fit in memory
    order = sorted(range(len(seqs)), key=lambda i: -len(seqs[i]))
    out: list[np.ndarray | None] = [None] * len(seqs)
    i = 0
    while i < len(order):
        longest = len(seqs[order[i]])
        n = max(1, budget // longest)
        idx = order[i : i + n]
        i += n
        ids = torch.zeros((len(idx), longest), dtype=torch.long)
        mask = torch.zeros((len(idx), longest), dtype=torch.long)
        for r, j in enumerate(idx):
            ids[r, : len(seqs[j])] = torch.tensor(seqs[j])
            mask[r, : len(seqs[j])] = 1
        logits = m.logits(ids, mask)[:, :-1].float()
        targets = ids[:, 1:].to(logits.device)
        picked = logits.gather(-1, targets[..., None])[..., 0] - torch.logsumexp(logits, dim=-1)
        del logits
        picked = check_finite(picked.masked_fill(mask[:, 1:].to(picked.device) == 0, 0.0), m).cpu().numpy()
        for r, j in enumerate(idx):
            out[j] = picked[r, : len(seqs[j]) - 1]
    return out  # type: ignore[return-value]


@torch.no_grad()
def next_token_logprobs(m: Model, seq: list[int]) -> torch.Tensor:
    """log p(next token | seq) over the whole vocabulary."""
    if len(seq) > m.max_len:
        seq = [seq[0]] + seq[-(m.max_len - 1):]
    ids = torch.tensor([seq])
    last = m.logits(ids, torch.ones_like(ids), last_only=True)[0, -1].float()
    return check_finite(torch.log_softmax(last, dim=-1), m).cpu()


def continuation_scores(m: Model, context: str, conts: list[str]) -> list[tuple[float, int]]:
    """Summed log-probability of each continuation after the context, and its length in UTF-8 bytes."""
    ctx = m.encode(context)
    cont_ids = []
    for c in conts:
        full = m.encode(context + c)
        # If the tokenizer merged across the boundary, score the continuation on its own tokens.
        cont_ids.append(full[len(ctx):] if full[: len(ctx)] == ctx else m.encode(c))
    nbytes = [len(c.encode("utf-8")) for c in conts]
    if all(len(c) == 1 for c in cont_ids):  # one token each (answer letters): one forward pass is enough
        lp = next_token_logprobs(m, [m.prefix] + ctx)
        return [(float(lp[c[0]]), b) for c, b in zip(cont_ids, nbytes)]
    lps = token_logprobs(m, [[m.prefix] + ctx + c for c in cont_ids])
    return [(float(lp[-len(c):].sum()) if c else -math.inf, b) for lp, c, b in zip(lps, cont_ids, nbytes)]


def run_bpb(m: Model, docs: list[str]) -> dict:
    """Bits per byte over whole documents. A document longer than the model's context is scored in
    windows that overlap by half, so every token is predicted once, with at least half a window of
    text before it."""
    seqs, scored, tokens = [], [], 0
    window, keep = m.max_len, m.max_len // 2
    for d in docs:
        toks = m.encode(d)
        tokens += len(toks)
        seqs.append([m.prefix] + toks[: window - 1])
        scored.append(min(len(toks), window - 1))
        pos = window - 1
        while pos < len(toks):
            new = toks[pos : pos + window - keep]
            seqs.append(toks[pos - keep : pos] + new)
            scored.append(len(new))
            pos += len(new)
    lps = token_logprobs(m, seqs)
    nll = -sum(float(lp[-k:].sum()) for lp, k in zip(lps, scored) if k)
    nbytes = sum(len(d.encode("utf-8")) for d in docs)
    chars = sum(len(d) for d in docs)
    return {"bpb": round(nll / math.log(2) / nbytes, 4), "chars_per_token": round(chars / max(tokens, 1), 3),
            "docs": len(docs)}


def belebele_prompt(r: dict) -> str:
    opts = "\n".join(f"{L}: {o}" for L, o in zip(LETTERS, r["options"]))
    return f"P: {r['passage']}\nQ: {r['question']}\n{opts}\nAnswer:"


def run_letters(m: Model, rows: list[dict], prompt_fn) -> dict:
    correct = 0
    for r in rows:
        scores = continuation_scores(m, prompt_fn(r), [f" {L}" for L in LETTERS])
        correct += int(np.argmax([s for s, _ in scores]) == r["answer"])
    return {"acc": round(correct / len(rows), 4), "n": len(rows)}


def run_cloze(m: Model, rows: list[dict]) -> dict:
    correct = 0
    for r in rows:
        ctx = f"{r['passage']}\n{r['question']}\n"
        scores = continuation_scores(m, ctx, r["options"])
        correct += int(np.argmax([s / max(b, 1) for s, b in scores]) == r["answer"])
    return {"acc": round(correct / len(rows), 4), "n": len(rows)}


def mmlu_prompt_fn(shots: list[dict]):
    def fmt(r: dict, with_answer: bool) -> str:
        opts = "\n".join(f"{L}. {o}" for L, o in zip(LETTERS, r["options"]))
        return f"{r['question']}\n{opts}\nAnswer:" + (f" {LETTERS[r['answer']]}\n\n" if with_answer else "")

    head = "".join(fmt(s, True) for s in shots)
    return lambda r: head + fmt(r, False)


def translate_prompt(m: Model, text: str, src: str, tgt: str, shots: list[tuple[str, str]]) -> list[int]:
    a, b = LANG_NAME[src], LANG_NAME[tgt]
    if m.chat:
        import hf_chat

        ask = f"Translate this {a} text into {b}. Reply with the translation only.\n\n{text}"
        return hf_chat.prompt_ids(m.tok, [{"role": "user", "content": ask}])
    head = "".join(f"{a}: {s}\n{b}: {t}\n\n" for s, t in shots)
    return [m.prefix] + m.encode(f"{head}{a}: {text}\n{b}:")


LABEL = re.compile(r"(?i)^(?:\*\*)?(?:translation|bangla|english|অনুবাদ|বাংলা|ইংরেজি)(?:\*\*)?\s*[:：]\s*")


def clean_translation(text: str) -> str:
    """The translation in a reply: its first line, without a thinking block, a heading line ("Here is the
    translation:"), a label in front ("Translation: ..."), bold or italic marks, or quotes around it all."""
    lines = [line.strip() for line in THINK.sub("", text).splitlines() if line.strip()]
    while len(lines) > 1 and lines[0].endswith((":", "：")) and len(lines[0]) <= 80:
        lines.pop(0)
    line = LABEL.sub("", lines[0]).strip().strip("*_`").strip() if lines else ""
    quotes = {'"': '"', "“": "”", "'": "'", "‘": "’", "«": "»"}
    if len(line) > 1 and quotes.get(line[0]) == line[-1] and line[0] not in line[1:-1]:
        line = line[1:-1].strip()
    return line


def run_flores(m: Model, data: dict, tgt: str, limit: int | None, batch: int) -> dict:
    """Translation into tgt from the other language, chrF++ over all the sentences together."""
    from sacrebleu.metrics import CHRF

    src = "en" if tgt == "bn" else "bn"
    test, dev = data[("flores", "devtest")], data[("flores", "dev")]
    sources, refs = test[src][:limit], test[tgt][:limit]
    shots = list(zip(dev[src][:FLORES_SHOTS], dev[tgt][:FLORES_SHOTS]))
    prompts = [translate_prompt(m, s, src, tgt, shots) for s in sources]
    room = [int(1.5 * len(m.encode(r))) + 16 for r in refs]  # a whole translation fits; rambling is cut
    order = sorted(range(len(sources)), key=lambda i: room[i])  # similar lengths together
    outs = [""] * len(sources)
    for k in range(0, len(order), batch):
        idx = order[k : k + batch]
        for i, text in zip(idx, m.generate([prompts[i] for i in idx], max(room[i] for i in idx))):
            outs[i] = clean_translation(text)
    score = CHRF(word_order=2).corpus_score(outs, [refs]).score
    return {"chrf++": round(score, 2), "n": len(outs), "prompt": "chat" if m.chat else f"{FLORES_SHOTS}-shot",
            "empty": sum(1 for o in outs if not o),
            "examples": [{"source": s, "output": o, "reference": r} for s, o, r in list(zip(sources, outs, refs))[:3]]}


def run_task(m: Model, task: str, lang: str, data: dict, opts: dict | None = None) -> dict:
    opts = opts or {}
    if task == "bpb":
        return run_bpb(m, data[("bpb", lang)])
    if task == "belebele":
        return run_letters(m, data[("belebele", lang)], belebele_prompt)
    if task == "belebele_cloze":
        return run_cloze(m, data[("belebele", lang)])
    if task == "mmlu":
        return run_letters(m, data[("mmlu", lang)], mmlu_prompt_fn(data[("mmlu_shots", lang)]))
    if task == "flores":
        return run_flores(m, data, lang, opts.get("limit"), opts.get("batch", 16))
    raise SystemExit(f"unknown task {task}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--model", action="append", required=True,
                    help="[LABEL=]NAME[+ADAPTER][@OPTIONS]; repeat for each model")
    ap.add_argument("--out", required=True, help="results .json (a .md table is written next to it)")
    ap.add_argument("--tasks", default=",".join(DEFAULT_TASKS), help=f"some of: {','.join(TASKS)}")
    ap.add_argument("--langs", default="bn,en")
    ap.add_argument("--docs", type=int, default=400, help="web documents per language for bits per byte")
    ap.add_argument("--limit", type=int, help="at most this many questions (or sentences) per test")
    ap.add_argument("--batch", type=int, default=16, help="translations written at once")
    ap.add_argument("--flores-archive", help="FLORES-200's flores200_dataset.tar.gz, if already downloaded")
    ap.add_argument("--drop-cache", action="store_true",
                    help="delete each Hugging Face model's downloaded files once it is scored (saves disk)")
    args = ap.parse_args()
    tasks = [t for t in args.tasks.split(",") if t]
    langs = [x for x in args.langs.split(",") if x]
    unknown = sorted(set(tasks) - set(TASKS)) + sorted(set(langs) - set(LANG_NAME))
    if unknown:
        raise SystemExit(f"unknown task or language: {', '.join(unknown)}")
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    results = json.loads(out.read_text(encoding="utf-8")) if out.exists() else {}

    data = {}
    for lang in langs:
        if "bpb" in tasks:
            data[("bpb", lang)] = web_docs(*(BN_WEB if lang == "bn" else EN_WEB), args.docs)
        if "belebele" in tasks or "belebele_cloze" in tasks:
            data[("belebele", lang)] = belebele(lang)[: args.limit]
        if "mmlu" in tasks:
            data[("mmlu", lang)] = global_mmlu(lang, "test")[: args.limit]
            data[("mmlu_shots", lang)] = global_mmlu(lang, "dev")[:5]
    if "flores" in tasks:
        data[("flores", "devtest")] = flores("devtest", args.flores_archive)
        data[("flores", "dev")] = flores("dev", args.flores_archive)
    opts = {"limit": args.limit, "batch": args.batch}

    def save() -> None:
        out.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")

    specs = [parse_spec(spec) for spec in args.model]
    for i, (label, name, adapter, dtype, mode) in enumerate(specs):
        t0 = time.time()
        print(f"\n== {label}", flush=True)
        row = results.get(label, {})
        row.pop("error", None)
        results[label] = row
        m = None
        try:
            m = load_model(name, dtype, adapter, mode)
            row.update({"model": name, "adapter": adapter, "params_m": round(m.n_params / 1e6, 1), "dtype": m.dtype,
                        "context": m.max_len, "asked_as": "chat" if m.chat else "text"})
            for lang in langs:
                for task in tasks:
                    tt = time.time()
                    row[f"{task}_{lang}"] = res = run_task(m, task, lang, data, opts)
                    shown = {k: v for k, v in res.items() if k != "examples"}
                    print(f"   {task}_{lang}: {shown} ({time.time() - tt:.0f} s)", flush=True)
                    for ex in res.get("examples", [])[:2]:  # read a few, not only the score
                        print(f"      {ex['source'][:150]}\n      -> {ex['output'][:200]}", flush=True)
                    save()
        except Exception as e:  # record it and go on with the other models
            row["error"] = f"{type(e).__name__}: {e}"[:300]
            print(f"   stopped: {row['error']}", flush=True)
        finally:
            row["seconds"] = round(time.time() - t0)
            save()
            if m is not None:
                m.release()
            later = {s[1] for s in specs[i + 1:]}  # the same model with an adapter, say, needs its files again
            if args.drop_cache and not name.startswith("qavor:") and name not in later:
                drop_cache(name)

    md = table(results, langs)
    out.with_suffix(".md").write_text(md, encoding="utf-8")
    print("\n" + md)


def drop_cache(repo_id: str) -> None:
    """Deletes a model's files from the Hugging Face cache (several models of 5-16 GB each add up)."""
    import shutil
    from huggingface_hub import constants
    folder = Path(constants.HF_HUB_CACHE) / ("models--" + repo_id.replace("/", "--"))
    if folder.exists():
        shutil.rmtree(folder, ignore_errors=True)
        print(f"   deleted the downloaded files of {repo_id}", flush=True)


def table(results: dict, langs: list[str]) -> str:
    def get(task, key):
        return lambda r: (r.get(task) or {}).get(key)

    cols = [("params (M)", lambda r: r.get("params_m"), "num"), ("format", lambda r: r.get("dtype"), "num")]
    for lang in langs:
        cols += [
            (f"bits/byte {lang} (lower is better)", get(f"bpb_{lang}", "bpb"), "num"),
            (f"chars/token {lang}", get(f"bpb_{lang}", "chars_per_token"), "num"),
            (f"Belebele {lang}", get(f"belebele_{lang}", "acc"), "pct"),
            (f"Belebele cloze {lang}", get(f"belebele_cloze_{lang}", "acc"), "pct"),
            (f"MMLU {lang}", get(f"mmlu_{lang}", "acc"), "pct"),
            (f"FLORES into {lang} (chrF++)", get(f"flores_{lang}", "chrf++"), "num"),
        ]
    cols = cols[:2] + [c for c in cols[2:] if any(c[1](r) is not None for r in results.values())]  # tests run
    lines = ["| model | " + " | ".join(c for c, _, _ in cols) + " |", "|---" * (len(cols) + 1) + "|"]
    notes = []
    for name, r in results.items():
        cells = []
        for _, f, kind in cols:
            v = f(r)
            cells.append("" if v is None else f"{100 * v:.1f}%" if kind == "pct" else str(v))
        mark = ""
        if "error" in r:
            notes.append(f"{len(notes) + 1}. {name}: {r['error']}")
            mark = f" ({len(notes)})"
        lines.append(f"| {name}{mark} | " + " | ".join(cells) + " |")
    if notes:
        lines += ["", "Stopped early:"] + notes
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    main()
