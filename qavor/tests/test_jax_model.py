"""The JAX model (TPU training) must be the same network as the PyTorch one: same weights, same outputs.
Run: python -m pytest tests/test_jax_model.py"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pytest
import torch

jax = pytest.importorskip("jax")
import jax.numpy as jnp  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from qavor import jax_model as jm  # noqa: E402
from qavor.model import ModelConfig, Qavor  # noqa: E402


def torch_model(n_kv_heads: int = 0, seed: int = 0) -> Qavor:
    torch.manual_seed(seed)
    cfg = ModelConfig(vocab_size=300, context_length=32, n_layers=3, n_heads=4, d_model=64, n_kv_heads=n_kv_heads)
    m = Qavor(cfg).eval()
    with torch.no_grad():  # norms away from 1, so a mix-up between them would show
        for name, p in m.named_parameters():
            if "norm" in name:
                p.add_(0.1 * torch.randn_like(p))
    return m


@pytest.mark.parametrize("n_kv_heads", [0, 2, 1])
def test_same_outputs_as_pytorch(n_kv_heads):
    m = torch_model(n_kv_heads)
    params = jm.params_from_state_dict(m.state_dict(), m.cfg)
    x = torch.randint(0, 300, (2, 32))
    y = torch.randint(0, 300, (2, 32))
    with torch.no_grad():
        logits, loss = m(x, y)
    jl = jm.logits_fn(params, jnp.asarray(x.numpy()), m.cfg)
    assert np.abs(np.asarray(jl) - logits.numpy()).max() < 1e-4
    for chunks in (1, 4):
        _, nll, count = jm.loss_and_count(params, jnp.asarray(x.numpy()), jnp.asarray(y.numpy()), m.cfg,
                                          jnp.float32, "dots", chunks)
        assert abs(float(nll / count) - float(loss)) < 1e-4


def test_weights_round_trip():
    m = torch_model(2)
    sd = jm.state_dict_from_params(jm.params_from_state_dict(m.state_dict(), m.cfg), m.cfg, include_head=True)
    assert set(sd) == set(m.state_dict())
    for k, v in m.state_dict().items():
        assert np.array_equal(sd[k], v.numpy()), k


def test_parameter_count_matches():
    m = torch_model(2)
    assert m.num_params() == m.cfg.num_params()


def test_recomputation_does_not_change_gradients():
    cfg = ModelConfig(vocab_size=300, context_length=32, n_layers=2, n_heads=4, d_model=64, n_kv_heads=2)
    p = jm.init_params(cfg, jax.random.PRNGKey(0))
    x = jax.random.randint(jax.random.PRNGKey(1), (2, 32), 0, 300)
    grads = {r: jax.grad(lambda q: jm.loss_and_count(q, x, x, cfg, jnp.float32, r, 2)[0])(p) for r in ("none", "dots", "full")}
    for r in ("dots", "full"):
        diff = max(float(jnp.abs(a - b).max()) for a, b in zip(jax.tree.leaves(grads["none"]), jax.tree.leaves(grads[r])))
        assert diff < 1e-6, r


def test_masked_targets_are_not_counted():
    cfg = ModelConfig(vocab_size=300, context_length=16, n_layers=1, n_heads=2, d_model=32)
    p = jm.init_params(cfg, jax.random.PRNGKey(0))
    x = jax.random.randint(jax.random.PRNGKey(1), (1, 16), 0, 300)
    y = x.at[0, :8].set(-1)
    _, _, count = jm.loss_and_count(p, x, y, cfg, jnp.float32)
    assert int(count) == 8
