"""Export a Qavor model folder to the Hugging Face Llama format.

  python scripts/export_hf.py --model out/mini-350m-tpu/best --out out/hf/qavor-mini-350m

The result loads with transformers (AutoModelForCausalLM / AutoTokenizer) and so works with the tools
built around it: benchmark harnesses (scripts/bench_bn.py, lm-evaluation-harness), vLLM for serving,
and fine-tuning libraries. Nothing about the model changes: Qavor's design is the Llama design
(RMSNorm, rotary positions, SwiGLU, no biases, tied embeddings, optional grouped-query attention).
The one difference is that Qavor's rotary embedding turns (even, odd) pairs of each head and Llama's
turns (first half, second half); the query and key weights are re-ordered to match, which gives the
same outputs. The export checks this: it runs both models on the same tokens and stops if the
outputs differ.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import torch

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from qavor import checkpoint  # noqa: E402
from qavor.tokenizer import ASSISTANT, END, EOT, PAD, SYSTEM, USER  # noqa: E402

# Chat format the Qavor chat models are trained on (tokenizer.chat_ids): <|role|>text<|end|> ...
CHAT_TEMPLATE = (
    "{% for m in messages %}<|{{ m['role'] }}|>{{ m['content'] | trim }}<|end|>{% endfor %}"
    "{% if add_generation_prompt %}<|assistant|>{% endif %}"
)


def rope_pairs_to_halves(w: torch.Tensor, n_heads: int, head_dim: int) -> torch.Tensor:
    """Re-order each head's output rows from (0,1),(2,3)... pairs to Llama's [0,2,4..., 1,3,5...]."""
    order = torch.cat([torch.arange(0, head_dim, 2), torch.arange(1, head_dim, 2)])
    return w.view(n_heads, head_dim, -1)[:, order, :].reshape(n_heads * head_dim, -1)


def to_llama_state_dict(model) -> dict:
    cfg = model.cfg
    sd = {k: v.detach().float().cpu() for k, v in model.state_dict().items()}
    d, kv, hd = cfg.d_model, cfg.kv_dim, cfg.head_dim
    out = {"model.embed_tokens.weight": sd["embed.weight"], "model.norm.weight": sd["norm.weight"]}
    for i in range(cfg.n_layers):
        p, q = f"blocks.{i}.", f"model.layers.{i}."
        qkv = sd[p + "attn.qkv.weight"]
        out[q + "self_attn.q_proj.weight"] = rope_pairs_to_halves(qkv[:d], cfg.n_heads, hd)
        out[q + "self_attn.k_proj.weight"] = rope_pairs_to_halves(qkv[d : d + kv], cfg.n_kv_heads, hd)
        out[q + "self_attn.v_proj.weight"] = qkv[d + kv :].clone()
        out[q + "self_attn.o_proj.weight"] = sd[p + "attn.proj.weight"]
        out[q + "input_layernorm.weight"] = sd[p + "norm1.weight"]
        out[q + "post_attention_layernorm.weight"] = sd[p + "norm2.weight"]
        out[q + "mlp.gate_proj.weight"] = sd[p + "ff.gate.weight"]
        out[q + "mlp.up_proj.weight"] = sd[p + "ff.up.weight"]
        out[q + "mlp.down_proj.weight"] = sd[p + "ff.down.weight"]
    return out


def llama_config(cfg, tok):
    from transformers import LlamaConfig

    kwargs = dict(
        vocab_size=cfg.vocab_size,
        hidden_size=cfg.d_model,
        intermediate_size=cfg.d_ff,
        num_hidden_layers=cfg.n_layers,
        num_attention_heads=cfg.n_heads,
        num_key_value_heads=cfg.n_kv_heads,
        head_dim=cfg.head_dim,
        max_position_embeddings=cfg.context_length,
        rms_norm_eps=1e-6,
        hidden_act="silu",
        tie_word_embeddings=True,
        attention_bias=False,
        mlp_bias=False,
        bos_token_id=tok.eot_id,  # documents start after <|endoftext|> in training
        eos_token_id=[tok.eot_id, tok.end_id],
        pad_token_id=tok.special[PAD],
    )
    try:  # transformers 5 keeps rotary settings in rope_parameters; 4.x took rope_theta
        return LlamaConfig(**kwargs, rope_parameters={"rope_type": "default", "rope_theta": cfg.rope_base})
    except TypeError:
        return LlamaConfig(**kwargs, rope_theta=cfg.rope_base)


def export(model_dir: str | Path, out_dir: str | Path, dtype: str = "float32", check: bool = True) -> Path:
    from transformers import LlamaForCausalLM, PreTrainedTokenizerFast

    model, tok, state = checkpoint.load(model_dir, "cpu")
    model.eval()
    cfg = model.cfg
    out_dir = Path(out_dir)
    hf_cfg = llama_config(cfg, tok)
    hf = LlamaForCausalLM(hf_cfg)
    missing, unexpected = hf.load_state_dict(to_llama_state_dict(model), strict=False)
    if set(missing) - {"lm_head.weight"} or unexpected:
        raise SystemExit(f"weights did not line up: missing {missing}, unexpected {unexpected}")
    hf.tie_weights()
    hf.eval()

    if check:
        g = torch.Generator().manual_seed(0)
        ids = torch.randint(0, tok.vocab_size, (2, min(64, cfg.context_length)), generator=g)
        with torch.no_grad():
            ours, _ = model(ids)
            theirs = hf(input_ids=ids).logits
        diff = (ours - theirs).abs().max().item()
        if diff > 1e-3:
            raise SystemExit(f"the exported model's outputs differ from Qavor's by {diff:.2e}; not saving")
        print(f"outputs match Qavor's (largest difference {diff:.1e})")

    if dtype != "float32":
        hf = hf.to(getattr(torch, dtype))
    out_dir.mkdir(parents=True, exist_ok=True)
    hf.save_pretrained(out_dir, safe_serialization=True)
    hf_tok = PreTrainedTokenizerFast(
        tokenizer_file=str(Path(model_dir) / "tokenizer.json"),
        bos_token=EOT,
        eos_token=EOT,
        pad_token=PAD,
        additional_special_tokens=[SYSTEM, USER, ASSISTANT, END],
        model_max_length=cfg.context_length,
        clean_up_tokenization_spaces=False,
    )
    hf_tok.chat_template = CHAT_TEMPLATE
    hf_tok.save_pretrained(out_dir)
    (out_dir / "qavor_export.json").write_text(json.dumps({
        "source": str(model_dir), "step": state.get("step"), "qavor_model_config": cfg.to_dict(),
        "note": "Qavor by Futels, trained from scratch. Llama-format export; query/key rows re-ordered for "
                "Llama's rotary layout.",
    }, indent=2))
    print(f"exported {cfg.num_params() / 1e6:.1f}M parameters -> {out_dir}")
    return out_dir


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--model", required=True, help="Qavor model folder (ckpt.pt or model.safetensors)")
    ap.add_argument("--out", required=True)
    ap.add_argument("--dtype", default="float32", choices=["float32", "float16", "bfloat16"])
    ap.add_argument("--no-check", action="store_true")
    args = ap.parse_args()
    export(args.model, args.out, args.dtype, check=not args.no_check)


if __name__ == "__main__":
    main()
