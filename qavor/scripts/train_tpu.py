"""Pretrain Qavor with JAX on TPUs (or any JAX devices): the large runs (350M and 1B parameters).

  python scripts/train_tpu.py --config configs/mini-350m-tpu.json --out out/mini-350m-tpu \
      --data bn-web=/path/to/bn-web --data en-web=/path/to/en-web

  --resume              continue from --out/state.npz
  --resume-from DIR     continue from DIR/state.npz instead (for example the previous Kaggle session's
                        output, which Kaggle mounts read-only under /kaggle/input)
  --time-budget-min N   save everything and stop cleanly before N minutes have passed, so a session
                        with a time limit (Kaggle: 9 hours on TPU) ends as a success and the next
                        session can continue from its output
  --no-warm-cache       don't read the token files through once in the background at the start (on
                        Kaggle's input disk that read is what lets training run at full speed early on)

Every device holds a slice of every weight and of the optimizer state (fully sharded data parallel),
so models too big for one chip still train. The data folders come from scripts/web_tokens.py; the
config's data.mixture says what share of the sequences each one gets. Writes into --out:

  log.jsonl          the same rows as scripts/train.py (loss, speed, held-out loss), so scripts/report.py
                     reads it; held-out loss is also given per source and in bits per byte
  state.npz/.json    everything needed to continue: weights, optimizer state, step
  best/              weights with the lowest held-out loss, in a format the PyTorch code reads
                     (scripts/generate.py, evaluate.py, serve.py, export_hf.py)
  last/              the weights when training finished
  pre_decay/         (schedule "wsd") weights and state where the learning rate starts to fall, so the
                     run can later be trained for longer from there
  status.json        {"finished": true/false, "step": ...}
"""

from __future__ import annotations

import argparse
import json
import math
import shutil
import sys
import time
from functools import partial
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import jax  # noqa: E402
import jax.numpy as jnp  # noqa: E402
import optax  # noqa: E402
from jax.sharding import Mesh, NamedSharding, PartitionSpec as P  # noqa: E402

from qavor import jax_model as jm  # noqa: E402
from qavor.config import ModelConfig  # noqa: E402
from qavor.webdata import Mixture, TokenSource, warm_page_cache  # noqa: E402

TRAIN_DEFAULTS = {
    "global_batch": 64,  # sequences per optimizer step
    "micro_batch": 16,  # sequences per forward/backward pass, over all devices together
    "max_steps": 1000,
    "lr": 1e-3,
    "min_lr": 1e-4,
    "warmup_steps": 100,
    # "cosine" (as scripts/train.py) or "wsd": warm up, hold the learning rate, then fall linearly over
    # the last decay_fraction of the steps. With wsd a run can be extended later from pre_decay/.
    "schedule": "cosine",
    "decay_fraction": 0.2,
    "weight_decay": 0.1,
    "beta1": 0.9,
    "beta2": 0.95,
    "eps": 1e-8,
    "grad_clip": 1.0,
    "eval_every": 500,
    "eval_windows": 64,  # held-out windows per source at each evaluation
    "log_every": 20,
    "save_every": 1000,
    "seed": 1337,
    "remat": "dots",  # none | dots | full: how much of the forward pass to recompute to save memory
    "loss_chunks": 1,  # >1: compute the output layer a slice of the sequence at a time (less memory)
    "z_loss": 0.0,  # small penalty on log(sum(exp(logits)))^2 that keeps large runs stable (1e-4)
    "compute_dtype": "bfloat16",
    "ckpt_opt_dtype": "float32",  # "bfloat16" halves state.npz for big models
    "weights_dtype": "float32",  # dtype of best/ and last/; "float16" halves them
}

# Peak dense bf16 throughput per chip (TFLOP/s), to report how much of the hardware is used.
PEAK_TFLOPS = {"v6 lite": 918, "v6e": 918, "v5p": 459, "v5 lite": 197, "v5e": 197, "v4": 275, "v3": 123}


def lr_at(step: int, cfg: dict) -> float:
    if step < cfg["warmup_steps"]:
        return cfg["lr"] * (step + 1) / cfg["warmup_steps"]
    if cfg["schedule"] == "wsd":
        start = decay_start(cfg)
        if step < start:
            return cfg["lr"]
        progress = min(1.0, (step - start) / max(1, cfg["max_steps"] - start))
        return cfg["lr"] + (cfg["min_lr"] - cfg["lr"]) * progress
    progress = min(1.0, (step - cfg["warmup_steps"]) / max(1, cfg["max_steps"] - cfg["warmup_steps"]))
    return cfg["min_lr"] + 0.5 * (1 + math.cos(math.pi * progress)) * (cfg["lr"] - cfg["min_lr"])


def decay_start(cfg: dict) -> int:
    return max(cfg["warmup_steps"], int(round(cfg["max_steps"] * (1 - cfg["decay_fraction"]))))


def make_schedule(cfg: dict):
    lr, min_lr, warm, total = cfg["lr"], cfg["min_lr"], cfg["warmup_steps"], cfg["max_steps"]
    start = decay_start(cfg)

    def schedule(count):
        step = count.astype(jnp.float32)
        warmup = lr * (step + 1) / warm
        if cfg["schedule"] == "wsd":
            progress = jnp.clip((step - start) / max(1, total - start), 0.0, 1.0)
            after = jnp.where(step < start, lr, lr + (min_lr - lr) * progress)
        else:
            progress = jnp.clip((step - warm) / max(1, total - warm), 0.0, 1.0)
            after = min_lr + 0.5 * (1 + jnp.cos(jnp.pi * progress)) * (lr - min_lr)
        return jnp.where(step < warm, warmup, after)

    return schedule


def make_optimizer(cfg: dict, params_shape) -> optax.GradientTransformation:
    return optax.chain(
        optax.clip_by_global_norm(cfg["grad_clip"]),
        optax.adamw(
            learning_rate=make_schedule(cfg),
            b1=cfg["beta1"],
            b2=cfg["beta2"],
            eps=cfg["eps"],
            weight_decay=cfg["weight_decay"],
            mask=jm.decay_mask(params_shape),
        ),
    )


def path_str(path) -> str:
    return jax.tree_util.keystr(path)


def leaf_spec(path, shape, n_dev: int) -> P:
    """Fully sharded data parallel: split each large array along its biggest axis that divides evenly
    over the devices (never the stacked layer axis, which the layer loop walks through). Small arrays
    (norm weights, step counters) are copied to every device."""
    if n_dev == 1 or int(np.prod(shape)) < 2**18:
        return P()
    axes = list(range(len(shape)))
    if "'blocks'" in path_str(path):
        axes = axes[1:]
    for ax in sorted(axes, key=lambda a: -shape[a]):
        if shape[ax] % n_dev == 0:
            spec = [None] * len(shape)
            spec[ax] = "data"
            return P(*spec)
    return P()


def shardings_for(tree_shape, mesh: Mesh):
    n_dev = mesh.devices.size
    return jax.tree_util.tree_map_with_path(
        lambda path, x: NamedSharding(mesh, leaf_spec(path, x.shape, n_dev)), tree_shape
    )


def flatten(tree) -> dict:
    return {path_str(p): leaf for p, leaf in jax.tree_util.tree_flatten_with_path(tree)[0]}


def save_state(path: Path, params, opt_state, info: dict, opt_dtype: str) -> None:
    """state.npz (weights + optimizer state, gathered to the host) and state.json, written so that a
    crash mid-write never leaves a broken checkpoint."""
    import ml_dtypes

    arrays = {}
    for k, v in flatten(params).items():
        arrays["params" + k] = np.asarray(jax.device_get(v))
    for k, v in flatten(opt_state).items():
        a = np.asarray(jax.device_get(v))
        if opt_dtype == "bfloat16" and a.dtype == np.float32 and a.ndim > 0:
            arrays["opt" + k + "|bf16"] = a.astype(ml_dtypes.bfloat16).view(np.uint16)
        else:
            arrays["opt" + k] = a
    path.mkdir(parents=True, exist_ok=True)
    tmp = path / "state.npz.tmp"
    with open(tmp, "wb") as f:
        np.savez(f, **arrays)
    tmp.replace(path / "state.npz")
    (path / "state.json").write_text(json.dumps(info, indent=2))


def load_state(path: Path, params_shape, opt_shape, param_sh, opt_sh):
    import ml_dtypes

    data = np.load(path / "state.npz")

    def restore(shape_tree, sh_tree, prefix):
        leaves, treedef = jax.tree_util.tree_flatten_with_path(shape_tree)
        shardings = jax.tree_util.tree_leaves(sh_tree)
        out = []
        for (p, leaf), sh in zip(leaves, shardings):
            k = prefix + path_str(p)
            if k in data:
                a = data[k]
            elif k + "|bf16" in data:
                a = data[k + "|bf16"].view(ml_dtypes.bfloat16).astype(np.float32)
            else:
                raise KeyError(f"{path}/state.npz has no {k}: was it saved by a different model or optimizer?")
            if a.shape != leaf.shape:
                raise ValueError(f"{k}: saved shape {a.shape}, model needs {leaf.shape}")
            out.append(jax.device_put(a.astype(leaf.dtype), sh))
        return jax.tree_util.tree_unflatten(treedef, out)

    params = restore(params_shape, param_sh, "params")
    opt_state = restore(opt_shape, opt_sh, "opt")
    info = json.loads((path / "state.json").read_text())
    return params, opt_state, info


def save_weights(dest: Path, params, cfg: ModelConfig, info: dict, tokenizer: Path, data_meta: dict,
                 dtype: str) -> None:
    """A model folder the PyTorch code loads (qavor.checkpoint.load): model.safetensors + qavor.json."""
    from safetensors.numpy import save_file

    sd = jm.state_dict_from_params(params, cfg)
    if dtype == "float16":
        sd = {k: v.astype(np.float16) for k, v in sd.items()}
    tmp = dest.with_name(dest.name + ".tmp")
    shutil.rmtree(tmp, ignore_errors=True)
    tmp.mkdir(parents=True)
    save_file(sd, str(tmp / "model.safetensors"), metadata={"format": "pt"})
    (tmp / "qavor.json").write_text(json.dumps({"model_config": cfg.to_dict(), **info}, indent=2))
    shutil.copyfile(tokenizer, tmp / "tokenizer.json")
    (tmp / "data_meta.json").write_text(json.dumps(data_meta, indent=2, ensure_ascii=False))
    shutil.rmtree(dest, ignore_errors=True)
    tmp.replace(dest)


def peak_tflops(device) -> float | None:
    kind = getattr(device, "device_kind", "").lower()
    for key, value in PEAK_TFLOPS.items():
        if key in kind:
            return float(value)
    return None


class Steps:
    """Shapes, shardings and the compiled training and evaluation steps for one model and config."""

    def __init__(self, cfg: ModelConfig, tc: dict, mesh: Mesh) -> None:
        self.cfg, self.tc, self.mesh = cfg, tc, mesh
        n_dev = mesh.devices.size
        if tc["micro_batch"] % n_dev or tc["global_batch"] % tc["micro_batch"]:
            raise SystemExit(f"micro_batch ({tc['micro_batch']}) must be a multiple of the {n_dev} devices and "
                             f"divide global_batch ({tc['global_batch']})")
        self.n_micro = n_micro = tc["global_batch"] // tc["micro_batch"]
        compute_dtype = jnp.dtype(tc["compute_dtype"])
        self.key = jax.random.PRNGKey(tc["seed"])
        self.params_shape = jax.eval_shape(partial(jm.init_params, cfg), self.key)
        self.tx = tx = make_optimizer(tc, self.params_shape)
        self.opt_shape = jax.eval_shape(tx.init, self.params_shape)
        self.param_sh = param_sh = shardings_for(self.params_shape, mesh)
        self.opt_sh = opt_sh = shardings_for(self.opt_shape, mesh)
        rep = NamedSharding(mesh, P())
        self.batch_sh = NamedSharding(mesh, P(None, "data", None))
        self.eval_sh = NamedSharding(mesh, P("data", None))
        act_sh = NamedSharding(mesh, P("data", None, None))

        def constrain(x):
            return jax.lax.with_sharding_constraint(x, act_sh)

        def train_step(params, opt_state, batch):
            def micro(carry, mb):
                g_acc, nll_acc, cnt_acc = carry

                def f(p):
                    tot, nll, cnt = jm.loss_and_count(p, mb[:, :-1], mb[:, 1:], cfg, compute_dtype, tc["remat"],
                                                      tc["loss_chunks"], tc["z_loss"], constrain)
                    return tot / cnt, (nll, cnt)

                (_, (nll, cnt)), g = jax.value_and_grad(f, has_aux=True)(params)
                return (jax.tree.map(jnp.add, g_acc, g), nll_acc + nll, cnt_acc + cnt), None

            zeros = jax.tree.map(lambda p, s: jax.lax.with_sharding_constraint(jnp.zeros_like(p), s), params, param_sh)
            zero = jnp.zeros((), jnp.float32)
            (g, nll, cnt), _ = jax.lax.scan(micro, (zeros, zero, zero), batch)
            g = jax.tree.map(lambda a: a / n_micro, g)
            updates, opt_state = tx.update(g, opt_state, params)
            params = optax.apply_updates(params, updates)
            return params, opt_state, {"loss": nll / cnt, "grad_norm": optax.global_norm(g)}

        self.train_step = jax.jit(train_step, in_shardings=(param_sh, opt_sh, self.batch_sh),
                                  out_shardings=(param_sh, opt_sh, {"loss": rep, "grad_norm": rep}),
                                  donate_argnums=(0, 1))

        def eval_step(params, batch):
            _, nll, cnt = jm.loss_and_count(params, batch[:, :-1], batch[:, 1:], cfg, compute_dtype, "none",
                                            tc["loss_chunks"], 0.0, constrain)
            return nll, cnt

        self.eval_step = jax.jit(eval_step, in_shardings=(param_sh, self.eval_sh), out_shardings=(rep, rep))

    def init(self):
        params = jax.jit(partial(jm.init_params, self.cfg), out_shardings=self.param_sh)(self.key)
        return params, jax.jit(self.tx.init, out_shardings=self.opt_sh)(params)

    def memory_report(self) -> str:
        """Compiles the training step without running it and reports the memory it needs per device."""
        T = self.cfg.context_length
        sds = lambda tree, sh: jax.tree.map(lambda x, s: jax.ShapeDtypeStruct(x.shape, x.dtype, sharding=s), tree, sh)
        batch = jax.ShapeDtypeStruct((self.n_micro, self.tc["micro_batch"], T + 1), jnp.int32, sharding=self.batch_sh)
        compiled = self.train_step.lower(sds(self.params_shape, self.param_sh), sds(self.opt_shape, self.opt_sh),
                                         batch).compile()
        m = compiled.memory_analysis()
        if m is None:
            return "this backend does not report memory use"
        gb = lambda b: f"{b / 2**30:.2f} GB"
        return (f"per device: arguments {gb(m.argument_size_in_bytes)}, outputs {gb(m.output_size_in_bytes)}, "
                f"temporary {gb(m.temp_size_in_bytes)}, generated code {gb(m.generated_code_size_in_bytes)}")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--config", required=True)
    ap.add_argument("--data", action="append", default=[], metavar="NAME=DIR",
                    help="token folder(s) from scripts/web_tokens.py, comma-separated if a source was made in parts; "
                         "repeat for each source in data.mixture")
    ap.add_argument("--out", required=True)
    ap.add_argument("--resume", action="store_true")
    ap.add_argument("--resume-from")
    ap.add_argument("--time-budget-min", type=float)
    ap.add_argument("--no-warm-cache", action="store_true",
                    help="don't read the token files through once in the background at the start")
    ap.add_argument("--max-steps", type=int)
    ap.add_argument("--stop-at-step", type=int, help="stop (saving, as for the time budget) after this step")
    ap.add_argument("--dry-run", action="store_true",
                    help="compile the training step, report the memory it needs per device, and stop")
    args = ap.parse_args(argv)
    t_start = time.time()

    raw = json.loads(Path(args.config).read_text())
    tc = {**TRAIN_DEFAULTS, **raw.get("train", {})}
    if args.max_steps is not None:
        tc["max_steps"] = args.max_steps
    cfg = ModelConfig(**raw["model"])
    mixture_w = raw.get("data", {}).get("mixture")
    out = Path(args.out)
    if args.dry_run:
        devices = jax.devices()
        steps = Steps(cfg, tc, Mesh(np.array(devices), ("data",)))
        print(f"{cfg.num_params() / 1e6:.1f}M parameters on {len(devices)} x {devices[0].device_kind}: "
              f"{steps.memory_report()}", flush=True)
        return 0
    out.mkdir(parents=True, exist_ok=True)

    sources = {}
    for item in args.data:
        name, _, path = item.partition("=")
        if not path:
            raise SystemExit(f"--data needs NAME=DIR, got {item!r}")
        sources[name] = TokenSource(path)
    if not sources:
        raise SystemExit("give at least one --data NAME=DIR")
    mixture_w = mixture_w or {n: 1.0 for n in sources}
    mixture = Mixture(sources, mixture_w, tc["seed"])
    if not args.no_warm_cache:  # most-read files first: the most sequences per token of the source
        share = dict(zip(mixture.names, mixture.probs))
        by_use = sorted(share, key=lambda n: share[n] / max(1, sources[n].train_tokens), reverse=True)
        warm_page_cache([p for n in by_use for p in sources[n].train_paths])
    first = sources[mixture.names[0]]
    tokenizer = first.dir / "tokenizer.json"
    if first.meta["vocab_size"] > cfg.vocab_size:
        raise SystemExit(f"the data uses {first.meta['vocab_size']} token ids but the model has {cfg.vocab_size}")
    data_meta = {"tokenizer_sha256": first.meta.get("tokenizer_sha256"), "vocab_size": first.meta["vocab_size"],
                 "mixture": dict(zip(mixture.names, mixture.probs.round(4).tolist())),
                 "sources": {n: s.meta for n, s in sources.items()}}

    devices = jax.devices()
    n_dev = len(devices)
    mesh = Mesh(np.array(devices), ("data",))
    steps = Steps(cfg, tc, mesh)
    n_micro = steps.n_micro
    T = cfg.context_length
    tokens_per_step = tc["global_batch"] * T
    params_shape, opt_shape, param_sh, opt_sh = steps.params_shape, steps.opt_shape, steps.param_sh, steps.opt_sh
    batch_sh, eval_sh = steps.batch_sh, steps.eval_sh

    resume_dir = Path(args.resume_from) if args.resume_from else (out if args.resume else None)
    if resume_dir is not None and not (resume_dir / "state.npz").exists():
        if args.resume_from:
            raise SystemExit(f"{resume_dir}/state.npz not found")
        resume_dir = None  # --resume with nothing saved yet: start from the beginning
    if resume_dir is not None:
        params, opt_state, info = load_state(resume_dir, params_shape, opt_shape, param_sh, opt_sh)
        start_step, best_val = info["step"], info.get("best_val", float("inf"))
        if info.get("model_config") != cfg.to_dict():
            raise SystemExit(f"{resume_dir} holds a model of a different shape than {args.config}")
        print(f"resuming from {resume_dir} at step {start_step}", flush=True)
        if resume_dir != out:  # bring the run's history along, so log.jsonl and best/ stay complete
            for name in ("log.jsonl", "best", "pre_decay"):
                src = resume_dir / name
                if src.exists() and not (out / name).exists():
                    (shutil.copytree if src.is_dir() else shutil.copyfile)(src, out / name)
    else:
        params, opt_state = steps.init()
        start_step, best_val = 0, float("inf")

    train_step, eval_step = steps.train_step, steps.eval_step

    # Fixed held-out windows per source, a whole number of device-sized groups.
    val_sets = {}
    for name in mixture.names:
        w = sources[name].val_windows(tc["eval_windows"], T + 1)
        w = w[: (len(w) // n_dev) * n_dev]
        if len(w) == 0:
            raise SystemExit(f"{name}: fewer than {n_dev} held-out windows of {T + 1} tokens (one per device): "
                             f"raise train.eval_windows (now {tc['eval_windows']}) or use a longer val.bin")
        val_sets[name] = w

    def evaluate(params) -> dict:
        row, total = {}, 0.0
        for name, windows in val_sets.items():
            nll_sum, cnt_sum = 0.0, 0.0
            for i in range(0, len(windows), tc["micro_batch"]):
                chunk = windows[i : i + tc["micro_batch"]]
                chunk = chunk[: (len(chunk) // n_dev) * n_dev]
                if len(chunk) == 0:
                    continue
                nll, cnt = eval_step(params, jax.device_put(chunk, eval_sh))
                nll_sum += float(nll)
                cnt_sum += float(cnt)
            loss = nll_sum / max(cnt_sum, 1.0)
            row[f"val_loss_{name}"] = round(loss, 5)
            bpt = sources[name].val_bytes_per_token()
            if bpt:
                row[f"val_bpb_{name}"] = round(loss / math.log(2) / bpt, 5)
            total += mixture.probs[mixture.names.index(name)] * loss
        row["val_loss"] = round(total, 5)
        row["val_ppl"] = round(math.exp(min(20.0, total)), 3)
        return row

    n_params = cfg.num_params()
    flops_per_token = 6 * n_params + 12 * cfg.n_layers * cfg.d_model * T
    peak = peak_tflops(devices[0])
    print(f"model: {n_params / 1e6:.1f}M parameters | {n_dev} x {devices[0].device_kind} | "
          f"{tokens_per_step:,} tokens per step ({n_micro} x {tc['micro_batch']} sequences of {T}) | "
          f"mixture {data_meta['mixture']} | steps {start_step} -> {tc['max_steps']}", flush=True)
    for name, s in sources.items():
        print(f"  {name}: {s.train_tokens / 1e9:.2f}B training tokens, {len(val_sets.get(name, []))} held-out windows",
              flush=True)

    log = (out / "log.jsonl").open("a")
    saved_steps = []

    def info(step: int) -> dict:
        return {"step": step, "best_val": best_val, "model_config": cfg.to_dict(), "train_config": tc,
                "mixture": data_meta["mixture"], "tokenizer_sha256": data_meta["tokenizer_sha256"],
                "saved_at": time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime())}

    def save(step: int, why: str) -> float:
        t = time.time()
        save_state(out, params, opt_state, info(step), tc["ckpt_opt_dtype"])
        took = time.time() - t
        saved_steps.append(step)
        print(f"saved state at step {step} ({why}, {took:.0f} s)", flush=True)
        return took

    def write_status(step: int, finished: bool) -> None:
        (out / "status.json").write_text(json.dumps({"finished": finished, "step": step,
                                                       "max_steps": tc["max_steps"], "best_val": best_val}))

    save_seconds = 60.0  # updated after the first save
    budget_s = args.time_budget_min * 60 if args.time_budget_min else None
    t_interval, steps_interval = time.time(), 0
    train_losses = []
    step = start_step
    host_batch = mixture.batch(step, tc["global_batch"], T + 1) if step < tc["max_steps"] else None
    while step < tc["max_steps"]:
        batch = jax.device_put(host_batch.reshape(n_micro, tc["micro_batch"], T + 1), batch_sh)
        params, opt_state, metrics = train_step(params, opt_state, batch)
        step += 1
        steps_interval += 1
        if step < tc["max_steps"]:
            host_batch = mixture.batch(step, tc["global_batch"], T + 1)  # built while the devices work

        if step % tc["log_every"] == 0 or step == start_step + 1:
            loss = float(metrics["loss"])
            if not math.isfinite(loss):
                raise SystemExit(f"loss became {loss} at step {step}; lower the learning rate or add z_loss")
            train_losses.append(loss)
            dt = time.time() - t_interval
            tok_s = tokens_per_step * steps_interval / max(dt, 1e-9)
            elapsed = time.time() - t_start
            left = (tc["max_steps"] - step) * dt / max(1, steps_interval)
            row = {"step": step, "loss": round(loss, 5), "lr": lr_at(step - 1, tc),
                   "grad_norm": round(float(metrics["grad_norm"]), 4), "tokens_per_sec": round(tok_s),
                   "elapsed_s": round(elapsed)}
            mfu = ""
            if peak:
                row["mfu"] = round(tok_s * flops_per_token / (peak * 1e12 * n_dev), 4)
                mfu = f" | {100 * row['mfu']:.0f}% of peak"
            print(f"step {step:>6} | loss {loss:.4f} | lr {row['lr']:.2e} | {tok_s:,.0f} tok/s{mfu} | "
                  f"{elapsed / 60:.0f} min so far, about {left / 60:.0f} min left", flush=True)
            log.write(json.dumps(row) + "\n")
            log.flush()
            t_interval, steps_interval = time.time(), 0

        if step % tc["eval_every"] == 0 or step == tc["max_steps"]:
            ev = evaluate(params)
            ev["train_loss"] = round(float(np.mean(train_losses[-max(1, tc["eval_every"] // tc["log_every"]):]))
                                     if train_losses else float(metrics["loss"]), 5)
            improved = ev["val_loss"] < best_val
            best_val = min(best_val, ev["val_loss"])
            per = " ".join(f"{k[9:]} {v:.4f}" for k, v in ev.items() if k.startswith("val_loss_"))
            bpb = " ".join(f"{k[8:]} {v:.3f}" for k, v in ev.items() if k.startswith("val_bpb_"))
            print(f"eval {step:>6} | train {ev['train_loss']:.4f} | val {ev['val_loss']:.4f} ({per})"
                  f"{' | bits/byte ' + bpb if bpb else ''}{' | new best' if improved else ''}", flush=True)
            log.write(json.dumps({"step": step, **ev}) + "\n")
            log.flush()
            if improved:
                save_weights(out / "best", params, cfg, {"step": step, "train_config": tc,
                             "extra": {"best_val": best_val, "last_eval": ev}}, tokenizer, data_meta,
                             tc["weights_dtype"])
            t_interval, steps_interval = time.time(), 0  # don't count evaluation time as training speed

        if tc["schedule"] == "wsd" and step == decay_start(tc) and not (out / "pre_decay" / "state.npz").exists():
            save_seconds = save(step, "start of the learning-rate decay")
            (out / "pre_decay").mkdir(exist_ok=True)
            for name in ("state.npz", "state.json"):
                shutil.copyfile(out / name, out / "pre_decay" / name)
        elif step % tc["save_every"] == 0 and step < tc["max_steps"]:
            save_seconds = save(step, "regular save")

        out_of_time = False
        if budget_s is not None and step < tc["max_steps"]:
            per_step = (time.time() - t_start) / max(1, step - start_step)
            out_of_time = time.time() - t_start + 2 * save_seconds + 3 * per_step + 60 > budget_s
        if out_of_time or (args.stop_at_step and step == args.stop_at_step and step < tc["max_steps"]):
            if step not in saved_steps:
                save(step, "time budget reached" if out_of_time else "asked to stop here")
            write_status(step, finished=False)
            log.close()
            print(f"stopped at step {step} of {tc['max_steps']}"
                  f"{' to stay inside the time budget' if out_of_time else ''}; "
                  f"continue with --resume (or --resume-from this folder)", flush=True)
            return 0

    if step not in saved_steps:
        save(step, "end of training")
    save_weights(out / "last", params, cfg, {"step": step, "train_config": tc,
                 "extra": {"best_val": best_val}}, tokenizer, data_meta, tc["weights_dtype"])
    write_status(step, finished=True)
    log.close()
    print(f"done at step {step}: lowest held-out loss {best_val:.4f} (weights in {out / 'best'}); "
          f"final weights in {out / 'last'}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
