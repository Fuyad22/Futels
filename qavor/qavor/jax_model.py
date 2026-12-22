"""Qavor in JAX, for training on TPUs (scripts/train_tpu.py).

The same network as model.py, written from scratch as plain functions over a dict of arrays: same
weights, same outputs (tests/test_jax_model.py checks this against the PyTorch model). The block
weights are stacked along a first "layer" axis, so all layers run in one jax.lax.scan, which compiles
in the same time at any depth. Weights keep PyTorch's (out, in) layout, so moving a model between
the two is a reshape, never a transpose, and a TPU-trained model is used, evaluated, exported and
served by the existing PyTorch code.
"""

from __future__ import annotations

import math

import jax
import jax.numpy as jnp
import numpy as np

from .config import ModelConfig

# Stacked JAX name -> the PyTorch state_dict name inside "blocks.<i>.".
BLOCK_KEYS = {
    "norm1": "norm1.weight",
    "qkv": "attn.qkv.weight",
    "proj": "attn.proj.weight",
    "norm2": "norm2.weight",
    "gate": "ff.gate.weight",
    "up": "ff.up.weight",
    "down": "ff.down.weight",
}
NO_DECAY = {"norm1", "norm2", "norm"}  # norm weights get no weight decay (as in scripts/train.py)


def init_params(cfg: ModelConfig, key: jax.Array) -> dict:
    """Random starting weights, drawn the way model.py draws them (normal, std 0.02; the two residual
    output projections scaled down by sqrt(2 * n_layers); norms at 1)."""
    d, f, n_layers, kv = cfg.d_model, cfg.d_ff, cfg.n_layers, cfg.kv_dim
    k = jax.random.split(key, 6)
    std, res_std = 0.02, 0.02 / math.sqrt(2 * n_layers)

    def normal(key, shape, s):
        return s * jax.random.normal(key, shape, jnp.float32)

    return {
        "embed": normal(k[0], (cfg.vocab_size, d), std),
        "blocks": {
            "norm1": jnp.ones((n_layers, d), jnp.float32),
            "qkv": normal(k[1], (n_layers, d + 2 * kv, d), std),
            "proj": normal(k[2], (n_layers, d, d), res_std),
            "norm2": jnp.ones((n_layers, d), jnp.float32),
            "gate": normal(k[3], (n_layers, f, d), std),
            "up": normal(k[4], (n_layers, f, d), std),
            "down": normal(k[5], (n_layers, d, f), res_std),
        },
        "norm": jnp.ones((d,), jnp.float32),
    }


def rope_tables(head_dim: int, length: int, base: float) -> tuple[np.ndarray, np.ndarray]:
    inv_freq = 1.0 / (base ** (np.arange(0, head_dim, 2, dtype=np.float32) / head_dim))
    freqs = np.outer(np.arange(length, dtype=np.float32), inv_freq).astype(np.float32)
    return np.cos(freqs), np.sin(freqs)


def rms_norm(x: jax.Array, w: jax.Array, eps: float = 1e-6) -> jax.Array:
    x32 = x.astype(jnp.float32)
    y = x32 * jax.lax.rsqrt(jnp.mean(x32 * x32, axis=-1, keepdims=True) + eps)
    return (y * w.astype(jnp.float32)).astype(x.dtype)


def apply_rope(x: jax.Array, cos: jax.Array, sin: jax.Array) -> jax.Array:
    """x: (batch, time, heads, head_dim); cos/sin: (time, head_dim / 2). Rotates pairs (even, odd),
    exactly as model.py does."""
    x32 = x.astype(jnp.float32)
    x1, x2 = x32[..., 0::2], x32[..., 1::2]
    c, s = cos[None, :, None, :], sin[None, :, None, :]
    out = jnp.stack((x1 * c - x2 * s, x1 * s + x2 * c), axis=-1)
    return out.reshape(x.shape).astype(x.dtype)


def _no_constraint(x):
    return x


def make_block(cfg: ModelConfig, cos, sin, compute_dtype, constrain=_no_constraint):
    n, kvh, hd, d = cfg.n_heads, cfg.n_kv_heads, cfg.head_dim, cfg.d_model

    def block(x, p):
        b, t, _ = x.shape
        h = rms_norm(x, p["norm1"])
        qkv = jnp.einsum("btd,od->bto", h, p["qkv"].astype(compute_dtype))
        q = qkv[..., :d].reshape(b, t, n, hd)
        k = qkv[..., d : d + cfg.kv_dim].reshape(b, t, kvh, hd)
        v = qkv[..., d + cfg.kv_dim :].reshape(b, t, kvh, hd)
        q, k = apply_rope(q, cos, sin), apply_rope(k, cos, sin)
        # Grouped-query attention: query heads [g*G, (g+1)*G) share key/value head g, the same
        # grouping as the PyTorch model's repeat_interleave.
        y = jax.nn.dot_product_attention(q, k, v, is_causal=True)
        x = constrain(x + jnp.einsum("btd,od->bto", y.reshape(b, t, d), p["proj"].astype(compute_dtype)))
        h = rms_norm(x, p["norm2"])
        g = jnp.einsum("btd,fd->btf", h, p["gate"].astype(compute_dtype))
        u = jnp.einsum("btd,fd->btf", h, p["up"].astype(compute_dtype))
        x = x + jnp.einsum("btf,df->btd", jax.nn.silu(g) * u, p["down"].astype(compute_dtype))
        return constrain(x)

    return block


REMAT_POLICIES = {
    # Keep nothing from the forward pass: least memory, about a third more compute.
    "full": "nothing_saveable",
    # Keep the outputs of the weight matrix products and recompute the rest (attention, norms):
    # a good middle ground for TPUs.
    "dots": "dots_with_no_batch_dims_saveable",
}


def hidden_states(params, idx, cfg: ModelConfig, compute_dtype=jnp.float32, remat: str = "none",
                  constrain=_no_constraint):
    """Final normalised hidden states, (batch, time, d_model), before the output layer."""
    if cfg.dropout:
        raise ValueError("the JAX model has no dropout; set model.dropout to 0")
    t = idx.shape[1]
    if t > cfg.context_length:
        raise ValueError(f"sequence of {t} tokens is longer than the context length")
    cos_np, sin_np = rope_tables(cfg.head_dim, t, cfg.rope_base)
    cos, sin = jnp.asarray(cos_np), jnp.asarray(sin_np)
    block = make_block(cfg, cos, sin, compute_dtype, constrain)
    if remat in REMAT_POLICIES:
        block = jax.checkpoint(block, policy=getattr(jax.checkpoint_policies, REMAT_POLICIES[remat]))
    elif remat != "none":
        raise ValueError(f"remat must be one of none, {', '.join(REMAT_POLICIES)}")
    x = constrain(jnp.take(params["embed"], idx, axis=0).astype(compute_dtype))
    x, _ = jax.lax.scan(lambda carry, p: (block(carry, p), None), x, params["blocks"])
    return rms_norm(x, params["norm"])


def logits_fn(params, idx, cfg: ModelConfig, compute_dtype=jnp.float32):
    x = hidden_states(params, idx, cfg, compute_dtype)
    return jnp.einsum("btd,vd->btv", x, params["embed"].astype(compute_dtype)).astype(jnp.float32)


def loss_and_count(params, idx, targets, cfg: ModelConfig, compute_dtype=jnp.bfloat16, remat: str = "none",
                   loss_chunks: int = 1, z_loss: float = 0.0, constrain=_no_constraint):
    """Summed next-token loss (nats) over positions whose target is >= 0, and how many there were.

    loss_chunks > 1 makes the output layer and loss one slice of the sequence at a time, recomputed in
    the backward pass, so the (batch, time, vocab) logits never sit in memory all at once.
    """
    x = hidden_states(params, idx, cfg, compute_dtype, remat, constrain)
    emb = params["embed"].astype(compute_dtype)
    b, t, d = x.shape
    if t % loss_chunks:
        raise ValueError("context length must be divisible by loss_chunks")

    def chunk_loss(xc, tc):
        logits = jnp.einsum("btd,vd->btv", xc, emb).astype(jnp.float32)
        lse = jax.nn.logsumexp(logits, axis=-1)
        picked = jnp.take_along_axis(logits, jnp.maximum(tc, 0)[..., None], axis=-1)[..., 0]
        valid = (tc >= 0).astype(jnp.float32)
        nll = jnp.sum((lse - picked) * valid)
        zl = jnp.sum(jnp.square(lse) * valid)
        return nll, zl, jnp.sum(valid)

    if loss_chunks == 1:
        nll, zl, count = chunk_loss(x, targets)
    else:
        xs = x.reshape(b, loss_chunks, t // loss_chunks, d).swapaxes(0, 1)
        ts = targets.reshape(b, loss_chunks, t // loss_chunks).swapaxes(0, 1)
        step = jax.checkpoint(lambda carry, xt: (tuple(a + c for a, c in zip(carry, chunk_loss(*xt))), None))
        zero = jnp.zeros((), jnp.float32)
        (nll, zl, count), _ = jax.lax.scan(step, (zero, zero, zero), (xs, ts))
    return nll + z_loss * zl, nll, count


# --- moving weights between the PyTorch and JAX models ---------------------------------------------

def params_from_state_dict(sd: dict, cfg: ModelConfig) -> dict:
    """PyTorch state_dict (tensors or numpy arrays) -> stacked JAX params (numpy, float32)."""

    def arr(name):
        v = sd[name]
        if hasattr(v, "detach"):
            v = v.detach().float().cpu().numpy()
        return np.asarray(v, dtype=np.float32)

    blocks = {
        jk: np.stack([arr(f"blocks.{i}.{tk}") for i in range(cfg.n_layers)])
        for jk, tk in BLOCK_KEYS.items()
    }
    return {"embed": arr("embed.weight"), "blocks": blocks, "norm": arr("norm.weight")}


def state_dict_from_params(params: dict, cfg: ModelConfig, include_head: bool = False) -> dict:
    """Stacked JAX params -> PyTorch state_dict names and numpy float32 arrays. The output layer shares
    the embedding matrix, so head.weight is left out unless include_head (safetensors files store
    each tensor once)."""
    p = jax.device_get(params)
    sd = {"embed.weight": np.asarray(p["embed"], np.float32), "norm.weight": np.asarray(p["norm"], np.float32)}
    for jk, tk in BLOCK_KEYS.items():
        stacked = np.asarray(p["blocks"][jk], np.float32)
        for i in range(cfg.n_layers):
            sd[f"blocks.{i}.{tk}"] = np.ascontiguousarray(stacked[i])
    if include_head:
        sd["head.weight"] = sd["embed.weight"]
    return sd


def decay_mask(params: dict) -> dict:
    """True for weights that get weight decay (matrices), False for norm weights."""
    return {
        "embed": True,
        "blocks": {k: k not in NO_DECAY for k in params["blocks"]},
        "norm": False,
    }
