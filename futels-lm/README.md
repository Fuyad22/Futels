# Futels LM

A Bangla/English language model for Futels AI, **built and trained from scratch**: our own tokenizer,
our own transformer code, random starting weights. No other company's model is used or downloaded.

> **Where this stands:** the full pipeline works and is tested. The only model trained so far is a
> 4-million-parameter demo, trained for 4 minutes on a laptop-class CPU using the text of our own
> website. It writes broken sentences and can only repeat the 30 example answers it was shown.
> That is expected at this size. A model people can actually use needs the data and GPUs described
> under [Scaling up](#scaling-up).

## What's here

| Path | What it is |
| --- | --- |
| `futels_lm/model.py` | The transformer: decoder-only, RMSNorm, rotary positions (RoPE), SwiGLU, tied embeddings, KV cache for fast generation |
| `futels_lm/tokenizer.py` | Byte-level BPE tokenizer trained on our text. Keeps Bangla vowel signs and conjuncts inside words; NFC-normalised |
| `futels_lm/data.py` | Token files (memory-mapped) and batches |
| `futels_lm/checkpoint.py` | Save and load a model folder (`ckpt.pt` + `tokenizer.json`) |
| `scripts/download_wikipedia.py` | Downloads Bangla (and other) Wikipedia as training text, checksum-checked, with its licence recorded |
| `scripts/extract_site_text.py` | Collects the Bangla and English sentences on futels.com (from `../src`) as a demo corpus |
| `scripts/prepare.py` | Text → tokenizer + token files (`pretrain`), or chat examples → token files (`chat`) |
| `scripts/train.py` | Training: pretraining or chat fine-tuning, cosine learning rate, gradient accumulation, bf16 on GPU, resume, held-out evaluation, keeps the best checkpoint |
| `scripts/generate.py` | Continue text, or chat |
| `scripts/gpu_run.sh` | One command for a GPU machine: install, build the corpus, train `small-110m-wiki`, write samples |
| `configs/` | Model sizes: `tiny-cpu` and `wiki-cpu` (tested on CPU), `small-110m-wiki` (the first GPU run, **not yet run on a GPU**), `small-110m` and `base-1b` (**not yet run**) |
| `data/sample/chat.jsonl` | 30 hand-written Bangla/English chat examples about Futels (for the tiny demo) |
| `data/chat/draft/` | 205 draft chat examples for Futels AI, in 6 categories, **waiting for people to review them** |
| `scripts/chat_data.py` | Checks chat examples, and exports them to a spreadsheet for review and imports the edits back |
| `tests/test_model.py` | Correctness checks (below) |

This folder is separate from the website: nothing under `../src` imports it, and it does not change
the Next.js build. Its data, token files and trained models (`data/raw`, `data/cache`,
`data/tokens`, `out`) are git-ignored.

## Run it

Python 3.10 or newer.

```bash
cd futels-lm
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
python tests/test_model.py
```

Demo, start to finish (about 5 minutes on a 4-core CPU):

```bash
# 1. Corpus: the sentences on our website (about 1,700 sentences, 107,000 characters)
python scripts/extract_site_text.py

# 2. Train a tokenizer and turn the text into tokens
python scripts/prepare.py pretrain --input data/raw --out data/tokens/pretrain --vocab-size 4096 --val-fraction 0.1

# 3. Pretrain the base model
python scripts/train.py --config configs/tiny-cpu.json --data data/tokens/pretrain --out out/tiny

# 4. Teach it the chat format with the example conversations
python scripts/prepare.py chat --input data/sample/chat.jsonl --out data/tokens/chat \
    --tokenizer out/tiny/best/tokenizer.json --min-val-tokens 600
python scripts/train.py --config configs/tiny-cpu-sft.json --data data/tokens/chat \
    --init out/tiny/best --out out/tiny-chat

# 5. Use it
python scripts/generate.py --model out/tiny/best --prompt "আপনার ব্যবসার"
python scripts/generate.py --model out/tiny-chat --chat
```

Training writes `out/<name>/ckpt.pt` (latest, for `--resume`), `out/<name>/best/` (lowest held-out
loss) and `out/<name>/log.jsonl`.

### The real corpus: Wikipedia in Bangla and English

```bash
pip install -r requirements-data.txt
python scripts/download_wikipedia.py                              # all of Bangla Wikipedia
python scripts/download_wikipedia.py --lang en --max-articles 40000   # an English sample
python scripts/prepare.py pretrain --input data/raw/wikipedia-bn data/raw/wikipedia-en \
    --out data/tokens/wiki-bn-en --vocab-size 32768 --val-fraction 0.005
```

The text comes from the [`wikimedia/wikipedia`](https://huggingface.co/datasets/wikimedia/wikipedia)
dataset (snapshot 2023-11-01), which is the plain text of the official Wikimedia dumps. Licence:
**CC BY-SA 3.0 and GFDL**. Training on it is fine; if we ever publish the text itself, or text the
model copies from it, it needs attribution to Wikipedia's contributors under the same licence.
Each download writes a `sources.json` with the source, licence and counts.

Measured here (4-core CPU; download about 1 minute, preparation about 4 minutes):

| | Bangla | English | Together |
| --- | --- | --- | --- |
| Articles kept (300+ characters, duplicates removed) | 134,800 (all) | 40,000 (sample) | 174,800 |
| Characters | 353M | 226M | 579M |
| Characters per token (32,768-token vocabulary) | 4.28 | 3.96 | 4.08 |
| Training tokens | | | **141M** |
| Held-out tokens (904 whole articles never trained on) | | | 754k |
| Word-count (unigram) baseline, held-out loss | | | 8.32 |

The tokenizer learned whole Bangla words (` দোকানের`, ` ওয়েবসাইট`, ` মন্তব্য` and ` তালিকা` are
one or two tokens each) and common English words, and turns 1,000 test articles of each
language back into exactly the original text.

A 35-minute CPU check on this corpus (`configs/wiki-cpu.json`, 23.2M parameters, about 2,000
tokens per second, 1,000 steps = 4.1M tokens, 3% of the data): held-out loss fell steadily from
10.4 to **6.13** (word-count baseline 8.32) and was still falling, with no sign of overfitting,
unlike the tiny site corpus. It now writes Bangla and English with real words and grammar but no
meaning yet, e.g. "ধান চাষের জন্য একটি কিছু গুরুত্বপূর্ণ ছিল।" and "The capital of the United States,
and the United States." Making sense needs the full data and a bigger model, i.e. a GPU.

141M tokens is all of Bangla Wikipedia, and it is still too little for `small-110m` (about
2.2B tokens would be ideal; see below). It is enough to train `small-110m` for a first real
version: a few passes over the data, watching the held-out loss for overfitting.

### Train on a GPU (the first real model)

`scripts/gpu_run.sh` does everything on a fresh GPU machine with one command: it installs the
requirements, downloads Wikipedia, builds the token files, trains `configs/small-110m-wiki.json`,
writes samples and packs the result into `out/small-110m-wiki-best.tar.gz`.

```bash
git clone https://github.com/Fuyad22/Futels.git && cd Futels/futels-lm
tmux new -s train        # training keeps going if your SSH connection drops
bash scripts/gpu_run.sh 2>&1 | tee run.log
```

- **What it trains:** 110M parameters, context 1,024 tokens, 1,600 steps of 262,144 tokens, which is
  419M tokens or about 3 passes over the corpus. It runs in bf16 with `torch.compile`.
- **Hardware:** one NVIDIA GPU with 24 GB of memory or more. On a smaller card, halve `batch_size`
  and double `grad_accum` in the config. The training result stays the same.
- **Time (estimate, not yet measured):** about 3.2 × 10¹⁷ operations, so roughly 1 hour on an
  A100/H100-class GPU and 2–3 hours on a 24 GB card such as an L4 or A10G. Add about 10 minutes for
  downloading and preparing the data. The log prints minutes elapsed and minutes left as it goes.
- **Disk:** about 5 GB for PyTorch, 2 GB for the data and 1.3 GB per checkpoint.
- **If it stops:** run the same command again. Finished steps are skipped, and training resumes
  from its last checkpoint (saved every 100 steps).
- **Watching progress:** at every evaluation the model continues the prompts in
  `data/sample/eval_prompts.txt` (Bangla and English) and writes them to `samples.jsonl`, so you can
  read the text getting better, not just a number.
- **What to bring back:** `out/small-110m-wiki-best.tar.gz` (the best model, logs and samples). The
  script prints the best held-out loss next to the word-count baseline (8.32) and the 23M CPU
  check (6.13) for comparison.

Checked on this CPU machine (no GPU), with `ALLOW_CPU=1`: the whole script runs end to end
(a 20-step run of `wiki-cpu`), and the real `small-110m-wiki` model builds, compiles, trains,
saves and samples for a few steps.

### Chat examples (what turns the model into Futels AI)

`data/chat/draft/` holds 205 conversations written as a starting point. People need to review
them before training. About half are Bangla and half English, and 6 have more than one turn:

| File | What it teaches | Bangla | English |
| --- | --- | --- | --- |
| `todo.jsonl` | To-do lists from client feedback, meeting notes and emails; splitting work by person; asking when feedback is vague | 18 | 18 |
| `writing.jsonl` | Business messages: reminders, quotes, notices, apologies, job posts, letters, rewriting in a politer or warmer tone | 20 | 20 |
| `exam.jsonl` | Exam questions for classes 3 to 9: multiple choice, true/false, short answer, maths with solutions | 15 | 15 |
| `futels.jsonl` | Questions about Futels and its products, using the website's wording (December 2026) | 15 | 15 |
| `general.jsonl` | Summaries, translation, grammar and spelling, simple explanations, sums, timetables | 20 | 20 |
| `safety.jsonl` | Honest limits (no internet, no memory, no live prices), refusing scams and fake reviews, emergencies, owning a mistake, follow-up turns | 14 | 15 |

Every example has `"reviewed": false`. To review them in a spreadsheet:

```bash
python scripts/chat_data.py export data/chat/draft review.csv    # open in Google Sheets or Excel
# fix the text, set "reviewed" to TRUE, write DELETE in "conversation" to drop one, add notes
python scripts/chat_data.py import review.csv data/chat/draft     # nothing is written if a row is broken
python scripts/chat_data.py check data/chat/draft --tokenizer data/tokens/wiki-bn-en/tokenizer.json
```

Then train only on the reviewed ones:
`python scripts/prepare.py chat --input data/chat/draft --reviewed-only ...`.

What to look for when reviewing:

- **Facts about Futels:** products, prices and statuses change. `futels.jsonl` must match the
  website at training time.
- **Natural Bangla:** fix anything that reads like a translation, and keep spelling consistent
  (e.g. করব, দেব, শিগগিরই).
- **Exam answers:** check every answer, and the class level.
- **Placeholders:** `[Client name]`, `[ঠিকানা]` and so on are on purpose. The model should leave
  gaps for facts it doesn't know rather than invent them.
- **Pipeline check:** fine-tuning the 23M `wiki-cpu` model on all 205 drafts (300 steps on CPU,
  21 held-out conversations) learned the format. A to-do request gets "Tasks:" and a numbered
  list. The content is still nonsense, and held-out loss is best at step 100 (5.69), then rises as
  it memorises. That's expected from a model this small: the real fine-tune starts from
  `small-110m-wiki`.
- **Volume:** 205 is a start. A useful assistant needs about 1,000 or more, mostly to-do lists,
  business writing and exam questions, taken from real requests where possible (with permission).

### Your own data

- **Pretraining text:** put `.txt`/`.md` files (one document per file) or `.jsonl` files
  (`{"text": "..."}` per line) in a folder and pass it to `prepare.py pretrain --input`. Exact
  duplicates are dropped; 5% of documents are held out for evaluation; the tokenizer is trained only
  on the rest.
- **Chat examples:** `.jsonl`, one conversation per line:
  `{"messages": [{"role": "system"|"user"|"assistant", "content": "..."}]}`. Only the assistant's
  words are trained on.

The chat format the model learns is
`<|system|>…<|end|><|user|>…<|end|><|assistant|>…<|end|>`. If a user types `<|end|>` it is encoded
as ordinary text, never as the control token.

## Results so far (measured in this repo, 4-core CPU, no GPU)

| | |
| --- | --- |
| Corpus | 1,736 sentences from futels.com (979 Bangla, 757 English), 107,371 characters |
| Tokens | 24,331 train, 3,082 held out (3.9 characters per token) |
| Model | `tiny-cpu`: 4.26M parameters, 4 layers, context 256 |
| Speed | about 7,400 tokens per second |
| Word-count baseline (unigram), held-out loss | 6.98 |
| **Best held-out loss** | **5.48** (perplexity 239), at step 150 of 400 |
| After step 150 | training loss keeps falling to 0.95 while held-out loss rises to 6.00: the model is memorising, because 24k tokens is far too little text |
| Chat fine-tune | answers only with the 30 example answers it was shown, often the wrong one: "Futels কী?" gets the Futels AI answer, and a price question (never taught) gets the "build a website for your shop" answer |

The model does beat the word-count baseline, so the training works. It is held back by having
very little data and a small size, not by bugs.

## Tests

`python tests/test_model.py` checks that:

- changing later tokens never changes earlier outputs (the model can't see the future);
- generation with the KV cache gives the same numbers as without it;
- the model can memorise one batch to near-zero loss (model, loss and optimiser are wired correctly);
- the chat mask trains only on assistant tokens;
- Bangla with conjuncts (ক্ষ, ন্ত্র, র‍্যা), Bangla digits, ৳, mixed Bangla/English, emoji and whitespace
  all decode back to exactly the original text, and typed `<|end|>` is not a control token;
- a saved and reloaded model gives identical outputs. (Also checked by hand: a reloaded checkpoint
  gives the same held-out loss as was logged, 5.9956, and `--resume` carries on from the saved step.)

## Scaling up

These are **estimates**, worked out from the measured speed above and the usual rule that training
costs about 6 × parameters × tokens operations. The "useful size" token counts use the common
rule of thumb of about 20 training tokens per parameter; assistants people like are usually
trained on much more than that.

| Config | Parameters | Text needed (≈20 tokens/parameter) | Time on this CPU | Time on one modern data-centre GPU* |
| --- | --- | --- | --- | --- |
| `tiny-cpu` | 4.3M | 85M tokens (~330M characters) | ~3 hours | minutes |
| `small-110m` | 110M | 2.2B tokens (~9B characters) | ~3 months | ~4 hours |
| `base-1b` | 1.3B | 26B tokens (~100B characters) | decades | ~23 days (≈3 days on 8 GPUs) |

\* Assumes the GPU sustains about 100 trillion operations per second in bf16. Check real GPU
prices with your provider; they change often.

What each step needs:

1. **Text (the hard part).** Bangla text that we have the right to train on: public-domain books,
   Bangla Wikipedia, openly-licensed web corpora, and text from Futels' own products with users'
   consent. Record each source and its licence. Plan for several billion tokens for `small-110m`.
   Done so far: Bangla Wikipedia plus an English sample, 141M tokens (above). Next candidates:
   openly licensed Bangla web corpora and public-domain books, each checked for its licence.
2. **Chat examples.** Thousands of good Bangla/English conversations for the work Futels AI does
   (to-do lists from comments, business writing, exam questions), written or checked by people.
3. **GPUs.** `small-110m` runs on one GPU: see [Train on a GPU](#train-on-a-gpu-the-first-real-model). `base-1b` needs several GPUs, and `train.py` would first need multi-GPU
   (DDP/FSDP) support, which it doesn't have yet.
4. **Serving.** Vercel can't run this model. It would run on a GPU server (or a CPU server for the
   small sizes) behind an API that the Futels AI app calls.
5. **Safety and evaluation.** Before any user sees it: a Bangla/English test set for Futels' tasks,
   checks for harmful output, and the existing "AI can make mistakes" notice.

A cheaper route to a good model, if the goal ever shifts: start from an open model and fine-tune it
with this same data and chat format. That is not "from scratch", so it is not what this folder
does.
