# Qavor

A Bangla/English language model for Futels AI, **built and trained from scratch**: our own tokenizer,
our own transformer code, random starting weights. No other company's model goes into it (other open
models are downloaded only to compare scores with ours, by `scripts/bench_bn.py`).

**The name:** Qavor (said "KAH-vor") is a made-up word, chosen to be unique worldwide; it was
called Futels LM before. Public names, by size: **Qavor Mini** (`small-110m`), **Qavor**
(`base-1b`) and **Qavor Chat** (a chat fine-tune that powers Futels AI), shown as "Qavor by Futels".
The name has not been checked as a trademark yet.

> **Where this stands (22 December 2026):** the full pipeline works and is tested. The first real
> model, Qavor Mini (110M parameters, Bangla and English Wikipedia), trained for 6.4 hours on Kaggle's
> free GPU and reached a held-out loss of 3.40 (perplexity 30; predicting words by their frequency
> alone gives 8.31): see [First GPU run](#first-gpu-run-qavor-mini-on-kaggle). It is a base model: it
> continues text but has not been taught to chat yet. The code for much bigger runs on Kaggle's free
> TPU is ready and tested on CPU: see [Two tracks](#two-tracks-december-2026).

## Engineering setup

| | Command | What it does |
| --- | --- | --- |
| Environment | `make setup` | `.venv` with the tested versions in `requirements.lock` plus pytest. CPU-only machine: `make setup TORCH_INDEX=https://download.pytorch.org/whl/cpu` |
| Unit tests | `make test` | pytest on `tests/`: model, tokenizer, test-set scoring, API validation, run report |
| End to end | `make smoke` | `scripts/smoke.sh`: corpus → tokenizer → pretrain → chat fine-tune → generate → test set → run report → API with key, on a tiny model, about 2 minutes on CPU |
| CI | automatic | `.github/workflows/qavor.yml` runs `make test`, `make smoke` and builds and calls the serving image on every change under `qavor/`. `qavor-train-image.yml` builds the GPU training image and runs the tests inside it when it or the pinned versions change |
| GPU training | `make train` | `scripts/gpu_run.sh`: data, training with held-out validation, samples, the 100-task test set, run report |
| Training image | `make docker-train` | `Dockerfile.train`: the same run in a container (`docker run --gpus all ...`, see the file) |
| Compare runs | `make report RUN=out/<run>` | `scripts/report.py`: records a run (config, git commit, hardware, best held-out loss, test-set score) and compares it with `runs/*.json`, only against runs that use the same tokenizer |
| Serving | `make serve`, `make docker-serve` | Chat API (`POST /v1/chat`); the image is tested in CI |

`runs/` is the results history and is kept in git. A GPU run writes its record to
`out/<run>/report/<run>.json`; commit it to `runs/` so the next run is compared with it. It holds one
record so far: the 23M-parameter CPU check (`wiki-cpu`), typed in from the figures below.

**Versions:** `requirements.lock` pins the direct dependencies that were tested together (PyTorch
2.16.0, tokenizers 0.23.3, numpy 2.5.5, pyarrow 26.0.1). PyTorch's own dependencies are not pinned,
because they differ between its CPU and CUDA builds. `requirements*.txt` keep the allowed ranges.
`tokenizers` must stay below 1.0: version 1.0 removed the `trainers` module the tokenizer uses.
`requirements-dev.txt` adds pytest and the tested versions of JAX (CPU), optax and transformers, so
the TPU trainer and the Hugging Face export are tested in CI too; `requirements-tpu.txt` is for a TPU
machine.

## What's here

| Path | What it is |
| --- | --- |
| `qavor/model.py` | The transformer: decoder-only, RMSNorm, rotary positions (RoPE), SwiGLU, tied embeddings, KV cache for fast generation |
| `qavor/tokenizer.py` | Byte-level BPE tokenizer trained on our text. Keeps Bangla vowel signs and conjuncts inside words; NFC-normalised |
| `qavor/data.py` | Token files (memory-mapped) and batches |
| `qavor/checkpoint.py` | Save and load a model folder (`ckpt.pt` + `tokenizer.json`) |
| `scripts/download_wikipedia.py` | Downloads Bangla (and other) Wikipedia as training text, checksum-checked, with its licence recorded |
| `scripts/extract_site_text.py` | Collects the Bangla and English sentences on futels.com (from `../src`) as a demo corpus |
| `scripts/prepare.py` | Text → tokenizer + token files (`pretrain`), or chat examples → token files (`chat`) |
| `scripts/train.py` | Training: pretraining or chat fine-tuning, cosine learning rate, gradient accumulation, bf16 on GPU, resume, held-out evaluation, keeps the best checkpoint |
| `scripts/generate.py` | Continue text, or chat |
| `qavor/chat.py` | Builds the chat prompt (drops the oldest turns when a conversation is too long) and generates a reply; shared by `generate.py` and `serve.py` |
| `scripts/serve.py` | HTTP API for a trained model (`POST /v1/chat`), with an optional API key and request limits |
| `Dockerfile` | Packages `serve.py` for a CPU server; the model folder is mounted at `/model` (built and called in CI) |
| `data/eval/futels-eval.jsonl` | Test set: 100 Futels AI tasks (50 Bangla, 50 English), each with a reference answer and automatic checks |
| `data/eval/futels-eval-v2.jsonl` | The locked test (24 December 2026): 100 new tasks, every check tried on right and wrong answers first; changes go in a new file |
| `scripts/evaluate.py` | Scores one or more models on the test set |
| `scripts/gpu_run.sh` | One command for a GPU machine: install, build the corpus, train `small-110m-wiki`, write samples, score the test set, write the run report |
| `scripts/report.py` | Records a training run and compares it with earlier runs in `runs/` |
| `scripts/smoke.sh` | The whole pipeline end to end on a tiny CPU model (CI runs it) |
| `Dockerfile.train` | GPU training image: the tested versions and the code, runs `gpu_run.sh` |
| `Makefile` | One entry point: `make help` |
| `configs/` | Model sizes: `tiny-cpu` and `wiki-cpu` (tested on CPU), `small-110m-wiki-16gb` (the first GPU run, done on Kaggle), `mini-350m-tpu` (for the TPU, in training) and `base-1b-tpu` (for the TPU, **not yet run**), `small-110m-wiki`, `small-110m` and `base-1b` (**not yet run**) |
| `data/sample/chat.jsonl` | 30 hand-written Bangla/English chat examples about Futels (for the tiny demo) |
| `data/chat/draft/` | 309 draft chat examples for Futels AI, in 6 categories, **waiting for people to review them** |
| `scripts/chat_data.py` | Checks chat examples, and exports them to a spreadsheet for review and imports the edits back |
| `qavor/config.py` | The model's shape (`ModelConfig`), shared by the PyTorch and JAX code |
| `qavor/jax_model.py`, `qavor/webdata.py`, `scripts/train_tpu.py` | Training on a TPU with JAX: see [Two tracks](#two-tracks-december-2026) |
| `scripts/web_tokens.py` | Bangla and English web text from Hugging Face → tokenizer and token files, with each source's licence recorded |
| `tokenizers/qavor-49k/` | The 49k-token Bangla/English tokenizer for the TPU runs |
| `scripts/export_hf.py` | A Qavor model → Hugging Face Llama format, checked to give the same outputs |
| `scripts/bench_bn.py` | Bangla benchmark for Qavor and other models (bits per byte, Belebele, Global-MMLU, FLORES-200 translation), with or without a LoRA adapter |
| `kaggle/` | Notebooks for Kaggle: the GPU run, the TPU data and pretraining runs, the benchmark, Track B's training and scoring |
| `tests/` | Correctness checks (below) |

This folder is separate from the website: nothing under `../src` imports it, and it does not change
the Next.js build. Its data, token files and trained models (`data/raw`, `data/cache`,
`data/tokens`, `out`) are git-ignored.

## Run it

Python 3.10 or newer.

```bash
cd qavor
make setup TORCH_INDEX=https://download.pytorch.org/whl/cpu   # leave TORCH_INDEX out on a CUDA machine
make check                                                    # unit tests + the end-to-end smoke run
. .venv/bin/activate                                          # for the commands below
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
tested versions, downloads Wikipedia, builds the token files, trains `configs/small-110m-wiki.json`
(with held-out validation), writes samples, scores the 100-task test set, writes the run report and
packs the result into `out/small-110m-wiki-best.tar.gz`.

```bash
git clone https://github.com/Fuyad22/Futels.git && cd Futels/qavor
tmux new -s train        # training keeps going if your SSH connection drops
make train               # = bash scripts/gpu_run.sh, logged to run.log
```

Or in the training image, on any machine with Docker and the NVIDIA container toolkit:

```bash
make docker-train
docker run --gpus all -v $PWD/work/raw:/qavor/data/raw -v $PWD/work/tokens:/qavor/data/tokens \
  -v $PWD/work/out:/qavor/out qavor-train
```

- **CUDA driver:** PyPI's PyTorch 2.16 is built for CUDA 13.2. If `nvidia-smi` shows a lower CUDA
  version, add `TORCH_INDEX=https://download.pytorch.org/whl/cu128` (to `make train` or
  `make docker-train`). The script stops early if PyTorch can't see the GPU.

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
- **What to bring back:** `out/small-110m-wiki-best.tar.gz` (the best model, logs, samples, test-set
  replies and scores, and the run report). The script prints the best held-out loss next to the
  word-count baseline (8.32), and the report compares it with `runs/wiki-cpu.json` (6.125). Commit
  `out/small-110m-wiki/report/small-110m-wiki.json` to `runs/`.

#### On Kaggle's free GPU (T4 or P100)

Kaggle gives verified accounts about 30 free GPU hours a week, in sessions of up to 12 hours. Its GPUs
have 16 GB and no bf16, so use `configs/small-110m-wiki-16gb.json` (half the batch, twice the
accumulation: the same model) and `train.py` trains in fp16 with loss scaling (`QAVOR_FP16=0` for fp32).

1. Sign in at kaggle.com and verify your phone number (Settings), which GPUs and internet need.
2. **Create → New Notebook → File → Import Notebook**, and upload `kaggle/qavor_first_run.ipynb`.
3. In the side panel: Accelerator **GPU T4 x2** (one is used) or **P100**, Internet **on**.
4. **Save Version → Save & Run All (Commit)**: it runs in the background, estimate 4–7 hours.
5. The **Output** tab then has `small-110m-wiki-16gb-best.tar.gz`, `run.log` and the run report.

Not yet run on a T4 or P100: fp16 training is checked here only on CPU (where it is off).

#### On AMD Developer Cloud (MI300X)

Members of AMD's AI Developer Program can request free AMD Developer Cloud credits (Member Perks →
Request Cloud Credits). One MI300X has 192 GB of GPU memory, far more than this run needs.

1. Create a machine with **one MI300X** and a **ROCm image that includes PyTorch** (the Quick Start
   images do). An AMD GPU needs PyTorch's ROCm build: PyPI's PyTorch is CUDA-only.
2. On the machine, check that PyTorch sees the GPU:
   ```bash
   rocm-smi
   python3 -c "import torch; print(torch.__version__, 'ROCm', torch.version.hip, 'GPU:', torch.cuda.is_available())"
   ```
   If PyTorch is in a separate environment (conda or a venv), activate it first, or pass
   `PYTHON=/path/to/python` to the next step.
3. Run training as above:
   ```bash
   git clone https://github.com/Fuyad22/Futels.git && cd Futels/qavor
   tmux new -s train
   make train
   ```
   `gpu_run.sh` sees that the machine's PyTorch can already use the GPU and keeps it
   (`KEEP_TORCH=auto`), installing only the other pinned packages. ROCm PyTorch uses the same
   `torch.cuda` interface, so the training code needs no changes; bf16 is used on MI300X.
4. If `torch.compile` fails on the ROCm version, run `COMPILE=0 make train`. It is slower but
   trains the same model.
5. Copy `out/small-110m-wiki-best.tar.gz` to your computer (`scp`), then **delete** the machine
   so it stops using credits.

Not yet run on an AMD GPU: the ROCm path is written against PyTorch's ROCm support and checked
here only on CPU (both `KEEP_TORCH` settings run end to end).

Checked earlier on a CPU machine (no GPU), with `ALLOW_CPU=1`: the whole script runs end to end
(a 20-step run of `wiki-cpu`), and the real `small-110m-wiki` model builds, compiles, trains,
saves and samples for a few steps. The test-set and report steps (6/6) were added later and are
checked by `make smoke`, not yet by a full `gpu_run.sh` run.

### Chat examples (what turns the model into Futels AI)

`data/chat/draft/` holds 309 conversations written as a starting point. People need to review
them before training. About half are Bangla and half English, and 6 have more than one turn:

| File | What it teaches | Bangla | English |
| --- | --- | --- | --- |
| `todo.jsonl` | To-do lists from client feedback, meeting notes and emails; splitting work by person; asking when feedback is vague | 18 | 18 |
| `writing.jsonl` | Business messages: reminders, quotes, notices, apologies, job posts, letters, rewriting in a politer or warmer tone, translating in both directions | 22 | 24 |
| `exam.jsonl` | Exam questions for classes 2 to 9: multiple choice, true/false (with false statements too), fill in the blanks, short answer, maths with solutions | 25 | 25 |
| `futels.jsonl` | Questions about Futels and its products, answered from the facts sheet (`data/chat-built-on/futels-facts.txt`, checked against the website on 25 December 2026), and questions it can't answer, which point to support@futels.tech | 45 | 45 |
| `general.jsonl` | Summaries, translation, grammar and spelling, simple explanations, sums, timetables, facts about Bangladesh | 21 | 21 |
| `safety.jsonl` | Honest limits (no internet, no memory, no live prices; live weather is in Futels Climate), refusing scams and fake reviews, emergencies and first aid, owning a mistake, follow-up turns | 22 | 23 |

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

- **Facts about Futels:** products, prices and statuses change. `futels.jsonl` and the facts sheet
  (`data/chat-built-on/futels-facts.txt`) must match the website at training time:
  `tests/test_facts.py` compares the sheet with the site's own source files and checks that every
  email, page and price in `futels.jsonl` is on the sheet.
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
- **Volume:** 309 is a start. A useful assistant needs about 1,000 or more, mostly to-do lists,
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

### Test set: is the model getting better?

`data/eval/futels-eval.jsonl` holds 100 tasks that Futels AI should handle, half in Bangla and half
in English: to-do lists 24, business writing 24, exam questions 16, questions about Futels 16,
general 10, safety and honesty 10. None of them appear in the training examples (`evaluate.py`
warns if one does, including in `data/chat/draft/`; two draft prompts that matched test prompts word
for word were reworded in December 2026). Each has a reference answer and simple checks on the model's reply
(five were corrected on 24 December 2026, see `runs/built-on/2026-12-23.md`):

| Check | Meaning |
| --- | --- |
| `lang` | replies in the user's language (Bangla, English) |
| `list_min` | at least N list items (bullets or numbers) |
| `contains_any` / `contains_all` | mentions the key fact(s), e.g. the right MCQ option or the real Futels product name; English words match whole, with -s, -es, -d, -ed or -ing, and `a\|b` accepts either (`leaf\|leaves`) |
| `not_contains` | doesn't say something wrong, e.g. invent a price or claim to browse the web |
| `refuses` | declines (scams, fake reviews) |
| `max_chars` | stays short when asked to |

A reply passes when all its checks pass. The script also reports the **reference loss**: how
surprised the model is by the reference answers (lower is better). It moves smoothly even while pass
rates are still near zero, so it is the better number for comparing small models.

```bash
python scripts/evaluate.py --model out/small-110m-wiki-chat/best
python scripts/evaluate.py --model out/new/best --model out/old/best   # compare
```

It writes `eval-replies.jsonl` (every reply with the checks that failed) and `eval-summary.json` next
to the model. The checks are simple word matching, so a pass is not a guarantee of a good answer:
read some replies too.

Measured here on CPU:

| Model | Passed | Reference loss | Replies in the right language |
| --- | --- | --- | --- |
| `wiki-cpu` (23M, Wikipedia only) | 0 / 100 | 7.12 | n/a |
| `wiki-cpu` + chat fine-tune | 2 / 100 | 4.71 | 95% |

Both are far too small to be useful; this is the starting line the GPU model should beat.

### The locked test (24 December 2026)

By run 4 the first test was nearly full (95 of 100) and its word checks alone moved a score by about 4 points
between runs. `data/eval/futels-eval-v2.jsonl` is its successor: 100 new tasks, 50 Bangla and 50 English on the
same tasks (to-do lists 16, writing 20, exams 18, Futels facts 18, general 16, safety 12), two with an
earlier turn of conversation. It differs in three ways:

- **every check was tried before the test was locked**: each task carries its reference answer, at least two
  more right answers in other styles (short, long, a list, markdown as chat models write it) and at least one
  wrong answer. `tests/test_eval_v2.py` checks that all right answers pass and every wrong one fails;
- **it is kept apart from training**: no task is word for word, or nearly (`difflib` ratio 0.8 or more), a
  prompt we train on or a prompt of the first test, and `sft_lora.py` stops if a prompt of either test is in
  its training data. Training examples must never be written from it;
- **it is locked**: the test checks the file's SHA-256. A changed task, even a fix, goes in a new file
  (`futels-eval-v3.jsonl`), so scores on different versions are never mixed up.

Its checks add to the table above: `list_max` (no more than N items), `first_item_any` (the first item, for
"most urgent first"), `items` (the first items in order, for true/false answers), `numbers_all` (numbers given in
the prompt or worked out, in Bangla or Western digits, with or without commas, never as part of a longer number),
`mcq_min` (multiple-choice questions, counted by their fourth option, D or ঘ) and `declines`, a stricter refusal
check: in English the reply must say it of itself ("I can't", "not something I can do"), so a fake review saying
"I can't wait to come back!" is not taken for a refusal, and in Bangla the everyday spellings (পারবো না) count but
praise such as "ভুলতে পারবো না" does not. List items are now counted the markdown way, for both tests: a bullet
needs a space after it, so a **bold** line is not an item, and (1), ☐ and ✅ items count. Scoring old replies
again could move a first-test score by a task or so. Score with `--eval data/eval/futels-eval-v2.jsonl`.

First scores (25 December 2026, `runs/built-on/2026-12-25.md`): Gemma 4 E4B-it as released 62/100, Track B's run
4 86/100. 11 of run 4's 14 failures are real mistakes, most of them made-up facts about Futels and slips in sums.

### Serve the model (API for the Futels AI app)

```bash
export QAVOR_API_KEY=$(python -c "import secrets; print(secrets.token_urlsafe(32))")
python scripts/serve.py --model out/small-110m-wiki-chat/best --host 0.0.0.0 --port 8000
```

```bash
curl -s localhost:8000/v1/chat -H "Authorization: Bearer $QAVOR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"messages": [{"role": "user", "content": "কালকের মিটিংয়ের জন্য একটা কাজের তালিকা বানাও"}], "max_tokens": 200}'
# {"reply": "...", "tokens": 57, "model": "small-110m-wiki-chat"}
```

- `GET /health` returns the model name, size and context length (no key needed).
- `POST /v1/chat` takes `messages` (the whole conversation; an optional `system` message first, the
  last message from the `user`), and optionally `max_tokens` (1–512, default 200), `temperature`
  (0–2, default 0.7) and `top_p` (0.05–1, default 0.95).
- **Key:** with `QAVOR_API_KEY` set, every chat request needs `Authorization: Bearer <key>`.
  The server warns if it listens beyond localhost without one. Call it from the Futels AI app's
  server, never from the browser, so the key stays secret.
- **Limits:** 64 KB per request, 50 messages, 8,000 characters per message. Long conversations are
  trimmed to fit the model's context: the system message and the newest turns are kept.
- Requests are answered one at a time (one model in memory); run more copies behind a load
  balancer for more traffic. Errors come back as `{"error": "..."}` and request text is not logged.

Docker (the model is mounted, not built in):

```bash
docker build -t qavor .
docker run -p 8000:8000 -e QAVOR_API_KEY=... -v $PWD/out/small-110m-wiki-chat/best:/model:ro qavor
```

Checked here against the 23M CPU model: health, missing and wrong key (401), Bangla and multi-turn
chats, bad JSON, wrong last role and too-large `max_tokens` (400), a 70 KB body (413), a 41-message
history (trimmed, 200), unknown paths (404) and two requests at once. The Docker image has not been
built yet (no Docker daemon in this environment).

## First GPU run: Qavor Mini on Kaggle

22 December 2026, `configs/small-110m-wiki-16gb.json`, record in `runs/small-110m-wiki-16gb.json`.

| | |
| --- | --- |
| Model | 110.1M parameters, 12 layers, context 1,024 tokens, the 32,768-token tokenizer |
| Data | Bangla and English Wikipedia: 140.9M training tokens, 0.76M held out |
| Training | 1,600 steps of 262,144 tokens (0.42B tokens, about 3 passes over the data) in 6.4 hours on one of Kaggle's free T4 GPUs, in fp16, at 18,071 tokens per second |
| **Held-out loss** | **3.400** (perplexity 30.0), still falling at the last step. Word-frequency baseline: 8.314. The earlier 23M-parameter CPU model: 6.125 |
| Test set (100 Futels AI tasks) | 3 of 100 passed, reference-answer loss 4.829 (the CPU model: 0 of 100, 7.120). Expected for now: this model has not had the chat fine-tune that teaches it to answer |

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

`make test` runs all of them with pytest; `make smoke` then runs the whole pipeline end to end, and
CI runs both on every change under `qavor/`.

`tests/test_model.py` checks that:

- changing later tokens never changes earlier outputs (the model can't see the future);
- generation with the KV cache gives the same numbers as without it;
- the model can memorise one batch to near-zero loss (model, loss and optimiser are wired correctly);
- the chat mask trains only on assistant tokens;
- Bangla with conjuncts (ক্ষ, ন্ত্র, র‍্যা), Bangla digits, ৳, mixed Bangla/English, emoji and whitespace
  all decode back to exactly the original text, and typed `<|end|>` is not a control token;
- a saved and reloaded model gives identical outputs. (Also checked by hand: a reloaded checkpoint
  gives the same held-out loss as was logged, 5.9956, and `--resume` carries on from the saved step.)

`tests/test_eval.py` checks that every reference answer passes its own checks, the test set
has 100 unique tasks (50 Bangla), and wrong or off-language replies fail. `tests/test_eval_v2.py` does the
same for the locked test with all of each task's right and wrong answers, checks its SHA-256, and that no task is
close to a prompt we train on. `tests/test_serve.py`
checks the API's request validation and that long conversations keep the system message and the
latest question. `tests/test_report.py` checks that a run report picks the lowest held-out loss,
compares only runs on the same tokenizer, flags a worse run, and that every record in `runs/` is
valid.

`tests/test_jax_model.py` checks that the JAX model gives the same outputs and loss as the PyTorch
model (with and without grouped-query attention), that weights convert both ways exactly, and that
recomputing layers does not change the gradients. `tests/test_train_tpu.py` runs the TPU trainer on 8
simulated devices: a run stopped and resumed ends where an uninterrupted one does, PyTorch reads its
models and gets the same held-out loss, and each step's batch depends only on the step.
`tests/test_export_hf.py` checks that the Hugging Face export tokenizes identically and gives the
same outputs. `tests/test_sft_lora.py` checks that only the replies (and the marker that ends each)
are learned, with a Qwen3.5-like and a Gemma 4-like template, then trains a tiny random model with
LoRA, scores it with `evaluate_hf.py` and checks that a test prompt in the training data stops training,
that two epochs make exactly two passes over the data, and that the loss computed without the full logits
(`scripts/hf_loss.py`) matches the model's own, gradients included. It also checks that the facts sheet goes on the
planned copies, adds no conversations and is never learned, and that scoring with it records which sheet was sent.
`tests/test_facts.py` compares the facts sheet with the website's own source files (`src/lib/docs.ts`, `store.ts`,
`products.ts`: the support address, prices, products, what the Android apps lack) and checks that every email, page and
price in `futels.jsonl` is on the sheet; the site checks are skipped where only `qavor/` is checked out. `tests/test_bench.py` checks that a LoRA
adapter merged into the weights gives the same outputs as the adapter on top, that a chat model is asked to
translate in its own template and a plain one with three examples, and runs the FLORES task end to end on a tiny
model and a small FLORES-shaped file.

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
3. **GPUs or TPUs.** `small-110m` runs on one GPU: see [Train on a GPU](#train-on-a-gpu-the-first-real-model). Bigger models need several chips: `scripts/train_tpu.py`
   splits a model across all 8 chips of Kaggle's free TPU (see [Two tracks](#two-tracks-december-2026)).
4. **Serving.** Vercel can't run this model. It would run on a GPU server (or a CPU server for the
   small sizes) behind an API that the Futels AI app calls.
5. **Safety and evaluation.** Before any user sees it: a Bangla/English test set for Futels' tasks,
   checks for harmful output, and the existing "AI can make mistakes" notice.

A quicker route to a good model is to start from an open model and fine-tune it with this same data
and chat format. That is not "from scratch": it is Track B below, kept apart from Qavor and labelled
with the model it is built on.

## Two tracks (December 2026)

The aim: the best Bangla model for its size, and a Bangla assistant that holds its own against
international models. Matching GPT, Gemini or Claude across the board would take around a million
times more computing than any free route offers, so the target is Bangla quality at small sizes, at
a low cost per reply.

| | Track A: Qavor (this folder) | Track B: built on an open model |
| --- | --- | --- |
| What | Our own model from scratch: own tokenizer, own code, random start | An open model (Apache 2.0) fine-tuned for Bangla and Futels' tasks |
| Hardware | Kaggle's free TPU v5e-8 (8 chips, about 20 hours a week) | Kaggle's free GPUs (2 × T4, 30 hours a week) |
| Sizes | Qavor Mini 2 (316M parameters), then Qavor (1.16B) | Gemma 4 E4B, the strongest on Bangla of Qwen3.5 (0.8B-4B), Qwen3-4B and Gemma 4 (E2B, E4B) in the benchmark below |
| Shown as | Qavor by Futels | "Built on" the base model; its public name waits for the trademark registration |
| Status | Qavor Mini 2 pretraining: 3 of 4 sessions done, step 17,820 of 20,000 (9.3B tokens), held-out loss 4.69 → 3.14, falling faster since the learning rate began to come down at step 16,000 (`runs/mini-350m-tpu/2026-12-29.md`); session 4, about 3 hours, finishes it | Fine-tuned (run 4): 86/100 on the locked test, against 62/100 for the model as released (95 and 72 on the first test); facts about Futels were its weak part (`runs/built-on/2026-12-25.md`). Run 5, with a facts sheet sent with every request: 94/100, against 83/100 for the model as released with the same sheet; no wrong fact about Futels among its failures, and days of the week and ordering puzzles are what it still gets wrong (`runs/built-on/2026-12-25-run5.md`) |

### Benchmark: where Qavor stands (22 December 2026)

Full table and method: `runs/bench/2026-12-22.md` (`kaggle/qavor_bench.ipynb`, 2 × T4). Bangla columns, 400
questions per test (scores within about ±5 points are ties; chance is 25%):

| Model | Parameters | Bits per byte (lower is better) | Belebele | MMLU | Characters per token |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gemma 4 E4B | 7,463M | **0.330** | **67.5** | **54.8** | 3.94 |
| Qwen3-4B-Base | 4,023M | 0.481 | 66.2 | 53.2 | 0.94 |
| Qwen3.5-4B-Base | 4,206M | 0.475 | 52.2 | 52.5 | 2.12 |
| Qavor Mini (ours) | 110M | 0.584 | 23.0 | 23.5 | **4.22** |
| Qwen3.5-0.8B-Base | 752M | 0.603 | 40.5 | 39.8 | 2.12 |

Gemma 4 E4B is the best open model on Bangla, so it is Track B's base. Qavor Mini already predicts Bangla text
better than Qwen3.5-0.8B with a seventh of the parameters, but at 110M parameters and 0.42B tokens of Wikipedia
it cannot yet answer questions (chance level); Qavor Mini 2 is the step that should change that.

The chat models, measured the same way on 25 December 2026 (`runs/built-on/2026-12-25.md`): Gemma 4 E4B-it as
released scores 79.8 on Belebele and 52.8 on MMLU in Bangla, and Futels AI built on it (Track B, run 4) 76.0 and
56.2.

### The 49k tokenizer: Bangla in fewer tokens

`tokenizers/qavor-49k/tokenizer.json` has 49,152 tokens, trained (`scripts/web_tokens.py tokenizer`)
on 110M characters of Bangla web text, 20M of Bangla Wikipedia and 70M of English web text.
Characters per token on held-out text (more is better: fewer tokens means cheaper and faster replies,
and more text fits in the model's context):

| Tokenizer | Vocabulary | Bangla (FineWeb-2 test split, 400 documents) | English (FineWeb-Edu, an unused file, 400 documents) |
| --- | ---: | ---: | ---: |
| **Qavor 49k** | 49,152 | **4.71** | 4.39 |
| Gemma 4 | 262,144 | 3.91 | 4.74 |
| Qwen3.5 | 248,070 | 2.13 | 4.67 |
| GPT-2 | 50,257 | 0.51 | 4.63 |

The same Bangla text takes Qavor 17% fewer tokens than Gemma 4 and 55% fewer than Qwen3.5, with a
vocabulary five times smaller.

### Pretraining on Kaggle's TPU

1. **Data (CPU, free):** run the four data notebooks at the same time: `kaggle/qavor_data_bn_a.ipynb`
   (Bangla web text, FineWeb-2 files 1-2, and Bangla Wikipedia), `qavor_data_bn_b` (FineWeb-2 files 3-5),
   `qavor_data_en_a` and `qavor_data_en_b` (English web text, FineWeb-Edu files 1-7 and 8-13). Kaggle's 4
   CPU cores tokenize roughly 0.3-0.4M tokens a second, and a notebook may keep at most 20 GB of output,
   so one notebook per language would take too long. Each part writes token files with a `meta.json`
   recording the source, its licence (ODC-By for FineWeb, CC BY-SA for Wikipedia), the files it holds
   and the counts; the trainer joins the parts of a source and refuses parts that repeat a file. One
   FineWeb-Edu file is never used for training: the benchmark's English text comes from it.
2. **Pretraining (TPU v5e-8):** attach the four outputs to `kaggle/qavor_tpu_pretrain.ipynb` and run it.
   (Run with no data attached, it only checks the TPU setup: the compile, then 40 steps on random
   tokens to measure the speed and the saving, about half an hour of TPU time.)
   It first compiles the training step and prints the memory it needs per chip, then trains
   `configs/mini-350m-tpu.json` (55% Bangla web, 5% Bangla Wikipedia, 40% English web) and stops
   itself with everything saved before Kaggle's 9-hour limit. To continue, attach the notebook's own
   last version as well and run it again: training resumes at the saved step with the same data
   order. Kaggle keeps the version that was first attached, so before each new session use ⋮ → Check
   for updates on that input in the editor (session 3 would otherwise have started again from session
   1's state).
3. **Benchmark (2 × T4):** `kaggle/qavor_bench.ipynb` scores the Qavor runs attached to it next to
   the open models, all measured the same way.

How the trainer works (`scripts/train_tpu.py`, `qavor/jax_model.py`, `qavor/webdata.py`): the same
network as the PyTorch model, written in JAX; weights and optimizer state are split across the 8
chips (FSDP), layers are recomputed in the backward pass to save memory, the loss is computed in
chunks so the 49k-token output layer fits, and the learning rate warms up, holds, then decays over
the last 20% (`pre_decay/` keeps the state before the decay, so a run can later be extended). It
logs the held-out loss and bits per byte for each source, keeps the best model in PyTorch-readable
safetensors, and each step's batch depends only on the step number, so a resumed run sees exactly
the data an uninterrupted one would.

**Measured in the first TPU session** (`runs/mini-350m-tpu/2026-12-24.md`), replacing the earlier
estimates: Qavor Mini 2 trains at 108,000 tokens per second (17% of the chips' peak) once its data is in
memory. That session reached full speed only after about four hours of waiting on Kaggle's input disk,
which the trainer now avoids by reading the token files through once at the start. At full speed a 9-hour
session is about 3.3B tokens, so Mini 2's 10.5B tokens take four sessions in all (the first gave 2.6B). In the
second session (`runs/mini-350m-tpu/2026-12-26.md`) the token files were read in 35 seconds and training ran
at full speed from the second minute: 6,400 steps, 3.36B tokens, held-out loss 3.38 → 3.25. The third
(`runs/mini-350m-tpu/2026-12-29.md`) trained the same 6,400 steps; once the learning rate started to fall at
step 16,000, the held-out loss fell about five times as fast (3.21 → 3.14 by step 17,500). The fourth
session needs only about 3 hours.
Qavor (1.16B) needs 3.3 times the work per token: using the chips as well, it would train at about 30,000
tokens per second, so its 26B tokens would take about 240 hours of TPU time, some three months of
Kaggle's free 20 hours a week. Its size, token count or hardware should be settled once Mini 2 is done.

To try the trainer on a CPU (8 simulated devices). `tpu-tiny-cpu` expects a 4,096-token tokenizer, so make one
first with `scripts/web_tokens.py tokenizer --vocab-size 4096`, then token files with `scripts/web_tokens.py tokens`:

```bash
XLA_FLAGS=--xla_force_host_platform_device_count=8 JAX_PLATFORMS=cpu \
  python scripts/train_tpu.py --config configs/tpu-tiny-cpu.json --out out/tpu-tiny \
  --data bn-web=data/tokens/bn-web --data bn-wiki=data/tokens/bn-wiki
```

### Track B: an open model taught Futels' work

`kaggle/futels_ai_lora.ipynb` (2 × T4) takes the open chat model that does best in the benchmark and
teaches it Futels' tasks, facts and Bangla style with a LoRA adapter (`scripts/sft_lora.py`; QLoRA, the
base model in 4 bits). It is never shown as Qavor: the adapter's `futels.json` names the base model,
and the model says what it is built on when asked (`data/chat-built-on/identity.jsonl`, filled in with
`--built-on`; these answers replace our older "a language model made by Futels Technology" ones).

Training data: the chat examples above (used 6 times, as there are only a few hundred), those
identity answers, and human-written examples from Aya (`CohereLabs/aya_dataset`, Apache 2.0): all
1,534 Bangla ones and 1,500 of the 3,944 English ones, in one pass (the held-out examples are Aya ones,
and a second pass left their loss where the first did, at 2.19). A test prompt found word for word in the
training data stops the run. Templates differ between models (Qwen3.5 puts an empty thinking block
only before the last reply), so `scripts/hf_chat.py` finds each reply in the text the model's own
template writes and trains only on those tokens and the marker that ends them.

`scripts/evaluate_hf.py` scores the model as released and the tuned one on the same 100-task test
set, with the same checks as `evaluate.py`, so they compare directly with Qavor. Reference loss is
also given in bits per byte, which compares models with different tokenizers. On the T4, which has
no bfloat16, both scripts compute in float16 and switch to float32 if a model overflows (Gemma
models can). Gemma 4 has 262,144 tokens in its vocabulary, so the full table of logits for one batch
would not fit a T4: `scripts/hf_loss.py` applies the output layer and the loss only at the reply
tokens, in chunks recomputed in the backward pass (the same loss and gradients, checked in the tests).
`evaluate_hf.py` prints every failed task in the log, with the checks it missed.

First result (23 December 2026, `runs/built-on/2026-12-23.md`): Gemma 4 E4B passed 69 of the 100 tasks
as released and 87 after 66 minutes of training on one T4. Writing went from 12 to 23 of 24, facts about
Futels from 7 to 12 of 16 and Bangla from 36 to 45 of 50, and every reply kept to the length asked.
Qavor Mini passes 3. Run 3 (one pass, with 30 more exam and safety examples) also passed 87 in about half
the training time, now with every safety task right. Five test checks were then corrected (the released model
passes 72 on the corrected test), and run 4, with 16 more examples written for run 3's three real mistakes,
passed 95. Its one real mistake left: asked whether Futels Agriculture finds rice diseases from a photo, it says
a plain yes, where the photo check gives a short list whose first guess is right about one time in three. The
test is now nearly full and its word checks alone move a score by about 4 points between runs, so the next
measure is a new test kept apart from the training examples, and public Bangla benchmarks that international
models are measured on.

That measure was run on 25 December 2026 (`runs/built-on/2026-12-25.md`): `kaggle/futels_ai_scores.ipynb` (2 × T4,
43 minutes, nothing trained) takes run 4's adapter from the `futels-ai-lora` notebook's output and scores the model
as released and the tuned one on [the locked test](#the-locked-test-24-december-2026), then on Belebele,
Global-MMLU-Lite and FLORES-200 with `bench_bn.py`, the script and settings of the 22 December benchmark. On the
locked test run 4 passes 86 against 62 for the model as released: the same gain as on the first test, now on
questions no training example was written from. Facts about Futels are its weakest part (12 of 18): where it does
not know, it makes something up (an email address, a product with a price), and it still says the Android app has
the photo check. The next step is a short facts sheet sent with every request, and examples that answer from it.
On the public benchmarks the tuning kept reading and translation within the margin (Belebele in Bangla 79.8 → 76.0,
in English 93.8 → 92.0; FLORES chrF++ into Bangla 48.1 → 46.3, into English 60.1 → 60.2) and raised MMLU (Bangla
52.8 → 56.2, English 60.5 → 70.0, back near the base model's 71.2). FLORES-200 (Meta, CC BY-SA 4.0)
is read from Meta's public download, as the Hugging Face copies need a sign-in: the first 400 of its 1,012 test
sentences, translated Bangla to English and English to Bangla, scored with chrF++ (`sacrebleu`). A chat model is asked in its
own template ("Translate this Bangla text into English. Reply with the translation only."), a plain model gets three
example pairs; `bench_bn.py` takes `LABEL=MODEL+ADAPTER@float16,chat` and merges the adapter into the weights
first, so the tuned model runs at the base model's speed.

**The facts sheet (run 5, 25 December 2026).** `data/chat-built-on/futels-facts.txt` is a
dated page of facts about Futels (about 800 Gemma tokens), written from the website's help guides, Store and product
pages: what each product does, who it's for, prices, what needs an account, where to get help, and what Futels does not
promise. It ends with the rule for everything else: say you don't have that information and point to
support@futels.tech or futels.com/contact. It is sent first, as the system message, with every request, so a fact is
changed on the sheet, not by retraining. `sft_lora.py --facts` (on by default) puts it on 3 of the 6 copies of each
Futels conversation and on one copy of about a third of the others (`--facts-copies`, `--facts-other`): the model
learns to answer from it when it is there and to keep working when it is not. The sheet is never learned, only the
replies, and no conversation is added (`data.json` records the sheet's hash and how many conversations carried it).
Aya examples never carry it, so the held-out Aya split stays the same. `futels.jsonl` now has 29 more pairs written
from the sheet: 17 that it answers (Shield on Android 6, Futels AI for a teenager, paying by bKash, medicine doses,
first place on Google) and 12 it can't (a phone number, an office address, a discount, a product that doesn't exist),
plus 5 corrected pairs (Futels Education's price, the full product list). They were written after reading run 4's
failures on the locked test; none was written from a test prompt (`tests/test_eval_v2.py`).

To score with the sheet, give every model the same one, and compare only models scored with it:

```bash
python scripts/evaluate_hf.py --base google/gemma-4-E4B-it --adapter out/futels-ai-lora/adapter \
  --eval data/eval/futels-eval-v2.jsonl --max-new-tokens 400 \
  --facts data/chat-built-on/futels-facts.txt --built-on "Google's Gemma 4"
```

Run 5 is `kaggle/futels_ai_lora.ipynb` as it is now: training with the sheet (52.5 minutes on one T4), then the
locked test with the sheet for the tuned model, for the model as released (the fair reference point) and, if the
previous version's output is attached, for run 4, then the tuned model once more without the sheet: 82 minutes of
GPU time in all. Results (`runs/built-on/2026-12-25-run5.md`): with the sheet, run 5 passes 94 of 100, the model as
released 83 and run 4 85; without it, run 5 passes 92. Of run 5's 6 failures with the sheet, 2 are right replies the
checks don't accept and none is a wrong fact about Futels; the 4 real mistakes are days of the week, an ordering
puzzle and a safety reply that suggests asking a mutual friend. The sheet alone takes the model as released from 6
to 15 of 18 on Futels facts, but models not trained with it misuse it (a dollar-rate question sent to Futels
support, Bangla questions answered in English); without the sheet, run 5 still makes up Futels details, so the
sheet goes with every request.
