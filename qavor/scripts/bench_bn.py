"""Bangla benchmark: Qavor next to international open models, every model measured the same way.

  python scripts/bench_bn.py --out runs/bench/2026-12-22.json \
      --model "Qavor Mini 2=qavor:out/mini-350m-tpu/best" --model Qwen/Qwen3.5-0.8B-Base --model google/gemma-4-E2B

A model is a Hugging Face model name, a folder in the Hugging Face format (scripts/export_hf.py makes
one from Qavor), or qavor:<folder> for a Qavor model folder as training writes it. Put LABEL= in front
to name it in the results. Add @float32 (or @bfloat16, @float16) to fix the number format, e.g.
google/gemma-4-E2B@float32. Without it a GPU runs the model in float16, and if float16 overflows (it
gives infinite or NaN outputs, as some models do) the model is loaded again in float32.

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

BN_WEB = ("HuggingFaceFW/fineweb-2", "data/ben_Beng/test/000_00000.parquet")
EN_WEB = ("HuggingFaceFW/fineweb-edu", "sample/10BT/013_00000.parquet")  # kept out of Qavor's training
DOC_CHARS = 2000
TASKS = ["bpb", "belebele", "belebele_cloze", "mmlu"]
LETTERS = ["A", "B", "C", "D"]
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


# --- models ------------------------------------------------------------------------------------------

def torch_dtype(dtype: str, cuda: bool) -> torch.dtype:
    return getattr(torch, dtype) if dtype != "auto" else (torch.float16 if cuda else torch.float32)


class Model:
    max_len: int
    prefix: int  # token every sequence starts with (beginning of text)
    vocab: int
    n_params: int
    dtype: str

    def encode(self, text: str) -> list[int]:
        raise NotImplementedError

    def logits(self, ids: torch.Tensor, mask: torch.Tensor, last_only: bool = False) -> torch.Tensor:
        raise NotImplementedError

    def release(self) -> None:
        del self.model
        gc.collect()
        if torch.cuda.is_available():
            torch.cuda.empty_cache()


class HFModel(Model):
    def __init__(self, name: str, dtype: str) -> None:
        from transformers import AutoModelForCausalLM, AutoTokenizer

        self.tok = AutoTokenizer.from_pretrained(name)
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
        self.model.eval()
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


def finite_outputs(m: Model) -> bool:
    ids = torch.tensor([[m.prefix] + m.encode(PROBE)[: m.max_len - 1]])
    with torch.no_grad():
        return bool(torch.isfinite(m.logits(ids, torch.ones_like(ids)).float()).all())


def parse_spec(spec: str) -> tuple[str, str, str]:
    """'LABEL=NAME@DTYPE' -> (label, name, dtype); the label and the dtype are optional."""
    label = None
    m = re.match(r"^([^/:@=]+)=(.+)$", spec)
    if m:
        label, spec = m.group(1).strip(), m.group(2)
    name, _, dtype = spec.partition("@")
    return label or spec, name, dtype


def load_model(name: str, dtype: str) -> Model:
    cls, path = (QavorModel, name[len("qavor:"):]) if name.startswith("qavor:") else (HFModel, name)
    m = cls(path, dtype or "auto")
    if finite_outputs(m):
        return m
    if dtype:  # the number format was chosen: report the problem instead of switching
        raise FloatingPointError(f"{m.dtype} overflows on this model (infinite or NaN outputs)")
    print(f"   {m.dtype} overflows on this model (infinite or NaN outputs): loading it again in float32", flush=True)
    m.release()
    m = cls(path, "float32")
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


def run_task(m: Model, task: str, lang: str, data: dict) -> dict:
    if task == "bpb":
        return run_bpb(m, data[("bpb", lang)])
    if task == "belebele":
        return run_letters(m, data[("belebele", lang)], belebele_prompt)
    if task == "belebele_cloze":
        return run_cloze(m, data[("belebele", lang)])
    if task == "mmlu":
        return run_letters(m, data[("mmlu", lang)], mmlu_prompt_fn(data[("mmlu_shots", lang)]))
    raise SystemExit(f"unknown task {task}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--model", action="append", required=True, help="[LABEL=]NAME[@DTYPE]; repeat for each model")
    ap.add_argument("--out", required=True, help="results .json (a .md table is written next to it)")
    ap.add_argument("--tasks", default=",".join(TASKS))
    ap.add_argument("--langs", default="bn,en")
    ap.add_argument("--docs", type=int, default=400, help="web documents per language for bits per byte")
    ap.add_argument("--limit", type=int, help="at most this many questions per test (quick checks)")
    ap.add_argument("--drop-cache", action="store_true",
                    help="delete each Hugging Face model's downloaded files once it is scored (saves disk)")
    args = ap.parse_args()
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    tasks = [t for t in args.tasks.split(",") if t]
    langs = [x for x in args.langs.split(",") if x]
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

    def save() -> None:
        out.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")

    for spec in args.model:
        label, name, dtype = parse_spec(spec)
        t0 = time.time()
        print(f"\n== {label}", flush=True)
        row = results.get(label, {})
        row.pop("error", None)
        results[label] = row
        m = None
        try:
            m = load_model(name, dtype)
            row.update({"model": name, "params_m": round(m.n_params / 1e6, 1), "dtype": m.dtype, "context": m.max_len})
            for lang in langs:
                for task in tasks:
                    tt = time.time()
                    row[f"{task}_{lang}"] = res = run_task(m, task, lang, data)
                    print(f"   {task}_{lang}: {res} ({time.time() - tt:.0f} s)", flush=True)
                    save()
        except Exception as e:  # record it and go on with the other models
            row["error"] = f"{type(e).__name__}: {e}"[:300]
            print(f"   stopped: {row['error']}", flush=True)
        finally:
            row["seconds"] = round(time.time() - t0)
            save()
            if m is not None:
                m.release()
            if args.drop_cache and not name.startswith("qavor:"):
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
        ]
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
