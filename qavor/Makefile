# Qavor: one entry point for setup, checks, training and serving.  `make help` lists the targets.
# PY is the Python to use (default: the project's .venv, made by `make setup`).
PY ?= .venv/bin/python
SHELL := /bin/bash
.SHELLFLAGS := -eo pipefail -c
# PyTorch source. Empty = PyPI (CUDA build, ~3 GB). For a CPU-only machine use
#   make setup TORCH_INDEX=https://download.pytorch.org/whl/cpu
TORCH_INDEX ?=
CONFIG ?= configs/small-110m-wiki.json
MODEL ?= out/small-110m-wiki/best
RUN ?= out/small-110m-wiki

.PHONY: help setup test smoke check train eval report serve docker-serve docker-train

help:
	@printf '%s\n' \
	  'make setup         venv with the tested versions (requirements.lock) and pytest' \
	  'make test          unit tests (model, tokenizer, test set, API, run report)' \
	  'make smoke         whole pipeline end to end on a tiny CPU model (~2 min)' \
	  'make check         test + smoke: what CI runs' \
	  'make train         on a GPU machine: data, training, samples, test set, run report' \
	  'make eval          score MODEL=<folder> on the 100-task test set' \
	  'make report        record RUN=<folder> and compare it with runs/*.json' \
	  'make serve         chat API for MODEL=<folder> on localhost:8000 (set QAVOR_API_KEY)' \
	  'make docker-serve  build the CPU serving image (qavor)' \
	  'make docker-train  build the GPU training image (qavor-train)'

setup:
	test -x $(PY) || python3 -m venv .venv
	$(PY) -m pip install -q --upgrade pip
	@if [ -n "$(TORCH_INDEX)" ]; then $(PY) -m pip install -q "$$(grep '^torch==' requirements.lock)" --index-url "$(TORCH_INDEX)"; fi
	$(PY) -m pip install -q -r requirements.lock -r requirements-dev.txt
	$(PY) -c "import torch; print('torch', torch.__version__, '| CUDA:', torch.cuda.is_available())"

test:
	$(PY) -m pytest -q tests

smoke:
	PYTHON=$(PY) bash scripts/smoke.sh

check: test smoke

train:
	CONFIG=$(CONFIG) TORCH_INDEX=$(TORCH_INDEX) bash scripts/gpu_run.sh 2>&1 | tee -a run.log

eval:
	$(PY) scripts/evaluate.py --model $(MODEL)

report:
	$(PY) scripts/report.py --run $(RUN) --config $(CONFIG) --runs runs

serve:
	$(PY) scripts/serve.py --model $(MODEL)

docker-serve:
	docker build -t qavor .

docker-train:
	docker build -f Dockerfile.train --build-arg TORCH_INDEX=$(TORCH_INDEX) -t qavor-train .
