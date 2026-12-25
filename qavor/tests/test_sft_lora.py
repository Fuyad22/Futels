"""Track B pieces on CPU: which tokens are learned (scripts/hf_chat.py), the LoRA trainer
(scripts/sft_lora.py) and the test-set scorer for Hugging Face models (scripts/evaluate_hf.py), with a
tiny random model and the repo's own tokenizer, so nothing is downloaded."""

import hashlib
import json
import subprocess
import sys
from pathlib import Path

import pytest

pytest.importorskip("peft")
from transformers import PreTrainedTokenizerFast, Qwen2Config, Qwen2ForCausalLM  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import hf_chat  # noqa: E402

# Like Qwen3.5's template: an empty thinking block only before the last reply.
QWEN_LIKE = (
    "{% for m in messages %}"
    "{% if m.role == 'assistant' and loop.last %}"
    "{{ '<|im_start|>assistant\\n<think>\\n\\n</think>\\n\\n' + m.content + '<|im_end|>\\n' }}"
    "{% else %}{{ '<|im_start|>' + m.role + '\\n' + m.content + '<|im_end|>\\n' }}{% endif %}"
    "{% endfor %}"
    "{% if add_generation_prompt %}{{ '<|im_start|>assistant\\n' }}"
    "{% if enable_thinking is defined and not enable_thinking %}{{ '<think>\\n\\n</think>\\n\\n' }}"
    "{% else %}{{ '<think>\\n' }}{% endif %}{% endif %}")
# Like Gemma 4's.
GEMMA_LIKE = (
    "{{ bos_token }}{% for m in messages %}"
    "{{ '<|turn>' + ('model' if m.role == 'assistant' else m.role) + '\\n' + (m.content | trim) + '<turn|>\\n' }}"
    "{% endfor %}{% if add_generation_prompt %}{{ '<|turn>model\\n' }}{% endif %}")


def tokenizer(template: str) -> PreTrainedTokenizerFast:
    tok = PreTrainedTokenizerFast(tokenizer_file=str(ROOT / "tokenizers/qavor-49k/tokenizer.json"))
    tok.add_special_tokens({"additional_special_tokens": ["<|im_start|>", "<|im_end|>", "<think>", "</think>",
                                                         "<|turn>", "<turn|>"],
                            "eos_token": "<|im_end|>", "bos_token": "<bos>", "pad_token": "<|endoftext|>"})
    tok.chat_template = template
    return tok


@pytest.mark.parametrize("template, end", [(QWEN_LIKE, "<|im_end|>"), (GEMMA_LIKE, "<turn|>")])
def test_only_the_replies_are_learned(template, end):
    tok = tokenizer(template)
    assert hf_chat.end_marker(tok) == end
    conv = [{"role": "user", "content": "Say hi"}, {"role": "assistant", "content": "hi"},
            {"role": "user", "content": "তোমার নাম কী?"}, {"role": "assistant", "content": " আমি Futels AI। \n"}]
    ids, labels = hf_chat.encode_chat(tok, conv, end)
    learned = tok.decode([t for t, x in zip(ids, labels) if x != -100])
    # both replies (the first is not matched inside "Say hi"), each with the marker that ends it
    assert learned == f"hi{end}আমি Futels AI।{end}"
    assert len(ids) == len(labels)
    prompt = tok.decode(hf_chat.prompt_ids(tok, conv[:1]))
    assert prompt.endswith("<think>\n\n</think>\n\n" if template == QWEN_LIKE else "<|turn>model\n")
    assert set(hf_chat.stop_ids(tok, end)) == {tok.eos_token_id, tok.convert_tokens_to_ids(end)}


def test_a_reply_the_template_changes_is_left_out():
    tok = tokenizer("{%- for m in messages -%}{{ m.content | upper }}\n{%- endfor -%}")
    assert hf_chat.encode_chat(tok, [{"role": "user", "content": "a"}, {"role": "assistant", "content": "b"}], "") is None


def run(*args):
    return subprocess.run([sys.executable, *map(str, args)], cwd=ROOT, capture_output=True, text=True,
                          encoding="utf-8", env={**__import__("os").environ, "PYTHONIOENCODING": "utf-8"})


def tiny_base(tmp_path):
    tok = tokenizer(QWEN_LIKE)
    cfg = Qwen2Config(vocab_size=len(tok), hidden_size=32, intermediate_size=64, num_hidden_layers=2,
                      num_attention_heads=2, num_key_value_heads=1, max_position_embeddings=1024,
                      tie_word_embeddings=True, eos_token_id=tok.eos_token_id, pad_token_id=tok.pad_token_id)
    base = tmp_path / "tiny"
    Qwen2ForCausalLM(cfg).save_pretrained(base)
    tok.save_pretrained(base)
    return base


def test_train_and_score_a_tiny_model(tmp_path):
    base = tiny_base(tmp_path)
    lora = tmp_path / "lora"
    r = run("scripts/sft_lora.py", "--base", base, "--out", lora, "--built-on", "Test Model 1",
            "--built-on-bn", "টেস্ট মডেল ১", "--aya-bn", "0", "--aya-en", "0", "--max-steps", "2",
            "--batch", "4", "--accum", "1")
    assert r.returncode == 0, r.stdout[-2000:] + r.stderr[-2000:]
    data = json.loads((lora / "data.json").read_text(encoding="utf-8"))
    assert data["our_answers_replaced_by_identity"] == 4  # "Who are you?" and "তুমি কে?", in two files
    assert data["end_marker"] == "<|im_end|>" and not data["left_out"]
    info = json.loads((lora / "adapter" / "futels.json").read_text(encoding="utf-8"))
    assert info["built_on"] == "Test Model 1" and info["steps"] == 2
    assert (lora / "adapter" / "adapter_model.safetensors").exists()
    assert [json.loads(line).get("held_out_loss") for line in (lora / "train-log.jsonl").read_text().splitlines()][-1]

    r = run("scripts/evaluate_hf.py", "--base", base, "--adapter", lora / "adapter", "--out", tmp_path / "eval",
            "--limit", "3", "--max-new-tokens", "4", "--batch", "2")
    assert r.returncode == 0, r.stdout[-2000:] + r.stderr[-2000:]
    summary = json.loads((tmp_path / "eval" / "eval-summary.json").read_text(encoding="utf-8"))
    assert summary["items"] == 3 and summary["adapter"] and summary["by_category"]["all"]["bits_per_byte"] > 0
    assert len((tmp_path / "eval" / "eval-replies.jsonl").read_text(encoding="utf-8").splitlines()) == 3


def test_two_epochs_take_two_passes_over_the_data(tmp_path):
    """Micro-batches carry over between epochs: 20 conversations in batches of 4 are 5 micro-batches an epoch,
    so 2 epochs with 3 micro-batches per step are 3 steps (10 // 3), not 2 steps per epoch and a third pass."""
    chat = tmp_path / "chat.jsonl"
    chat.write_text("".join((ROOT / "data/sample/chat.jsonl").read_text(encoding="utf-8").splitlines(True)[:10]),
                    encoding="utf-8")
    lora = tmp_path / "lora"
    r = run("scripts/sft_lora.py", "--base", tiny_base(tmp_path), "--out", lora, "--built-on", "Test Model 1",
            "--built-on-bn", "টেস্ট মডেল ১", "--aya-bn", "0", "--aya-en", "0", "--chat", chat, "--repeat-ours", "1",
            "--epochs", "2", "--batch", "4", "--accum", "3")
    assert r.returncode == 0, r.stdout[-2000:] + r.stderr[-2000:]
    rows = [json.loads(line) for line in (lora / "train-log.jsonl").read_text().splitlines()]
    assert len(json.loads((lora / "data.json").read_text(encoding="utf-8"))["by_source"]) == 2  # ours, identity
    assert [r["epoch"] for r in rows if "held_out_loss" in r] == [1, 2]
    assert json.loads((lora / "adapter" / "futels.json").read_text(encoding="utf-8"))["steps"] == 3


def test_the_facts_sheet_needs_the_base_models_name(tmp_path):
    sheet = tmp_path / "facts.txt"
    sheet.write_text("You are built on {base} ({base_bn}).\n", encoding="utf-8")
    assert hf_chat.facts_text(sheet, "M", "ম") == "You are built on M (ম)."
    with pytest.raises(SystemExit):
        hf_chat.facts_text(sheet, None)
    sheet.write_text("{base} {oops}", encoding="utf-8")
    with pytest.raises(SystemExit):
        hf_chat.facts_text(sheet, "M", "ম")
    hi = [{"role": "user", "content": "hi"}]
    assert hf_chat.with_system(hi, "") == hi and hf_chat.with_system(hi, "S")[0] == {"role": "system", "content": "S"}
    own = [{"role": "system", "content": "Answer in Bangla."}] + hi
    assert hf_chat.with_system(own, "S") == [{"role": "system", "content": "S\n\nAnswer in Bangla."}] + hi


def test_the_facts_sheet_goes_on_the_planned_copies(tmp_path):
    """Every Futels conversation (identity answers included) carries the sheet on --facts-copies of its copies,
    about --facts-other of the others on one copy; copies carry it, none are added, and it is never learned."""
    common = ["--base", tiny_base(tmp_path), "--built-on", "Test Model 1", "--built-on-bn", "টেস্ট মডেল ১",
              "--aya-bn", "0", "--aya-en", "0", "--repeat-ours", "4", "--max-len", "2048", "--data-only"]
    r = run("scripts/sft_lora.py", "--out", tmp_path / "with", "--facts-copies", "2", "--facts-other", "0.5", *common)
    assert r.returncode == 0, r.stdout[-2000:] + r.stderr[-2000:]
    r = run("scripts/sft_lora.py", "--out", tmp_path / "without", "--facts", "", *common)
    assert r.returncode == 0, r.stdout[-2000:] + r.stderr[-2000:]
    with_, without = (json.loads((tmp_path / d / "data.json").read_text(encoding="utf-8")) for d in ("with", "without"))
    assert without["facts"] is None and not (tmp_path / "with" / "adapter").exists()
    facts = with_["facts"]
    assert with_["train_conversations"] == without["train_conversations"]
    assert with_["learned_tokens"] == without["learned_tokens"]
    assert with_["train_tokens"] > without["train_tokens"] + 0.95 * facts["train_conversations"] * facts["tokens"]
    assert facts["copies_of_futels_conversations"] == 2 and facts["too_long_with_it"] == 0
    others = with_["train_conversations"] // 4 - facts["futels_conversations"]
    assert 0.3 * others < facts["train_conversations"] - 2 * facts["futels_conversations"] < 0.7 * others
    sent = hf_chat.facts_text(ROOT / "data/chat-built-on/futels-facts.txt", "Test Model 1", "টেস্ট মডেল ১")
    assert "Test Model 1" in sent and facts["sha256"] == hashlib.sha256(sent.encode("utf-8")).hexdigest()[:12]


def test_score_with_the_facts_sheet(tmp_path):
    base = tiny_base(tmp_path)
    args = ["scripts/evaluate_hf.py", "--base", base, "--out", tmp_path / "eval", "--limit", "2",
            "--max-new-tokens", "3", "--batch", "2", "--facts", "data/chat-built-on/futels-facts.txt"]
    r = run(*args)
    assert r.returncode != 0 and "--built-on" in r.stderr  # the sheet names the base model
    r = run(*args, "--built-on", "Test Model 1")
    assert r.returncode == 0, r.stdout[-2000:] + r.stderr[-2000:]
    summary = json.loads((tmp_path / "eval" / "eval-summary.json").read_text(encoding="utf-8"))
    assert summary["facts"]["file"] == "futels-facts.txt" and "facts sheet" in r.stdout


def test_a_test_prompt_in_the_training_data_stops_training(tmp_path):
    leak = tmp_path / "leak.jsonl"
    leak.write_text(json.dumps({"messages": [{"role": "user", "content": "Who made you?"},
                                             {"role": "assistant", "content": "Futels."}]}) + "\n", encoding="utf-8")
    r = run("scripts/sft_lora.py", "--base", "unused", "--out", tmp_path / "out", "--built-on", "X",
            "--built-on-bn", "X", "--aya-bn", "0", "--aya-en", "0", "--chat", leak)
    assert r.returncode != 0 and "eval-futels-en-08" in r.stderr


@pytest.mark.parametrize("cap", [None, 3.0])
def test_the_loss_without_full_logits_matches_the_models_own(cap):
    """scripts/hf_loss.py: the same loss and gradients as the model's own loss, in several chunks, with a tied
    output layer and with Gemma's final soft-cap; the output layer and the soft-cap come back afterwards."""
    import torch
    from transformers import Gemma3ForCausalLM, Gemma3TextConfig

    from hf_loss import HeadlessLoss

    torch.manual_seed(0)
    model = Gemma3ForCausalLM(Gemma3TextConfig(
        vocab_size=300, hidden_size=32, intermediate_size=64, num_hidden_layers=2, num_attention_heads=2,
        num_key_value_heads=1, head_dim=16, final_logit_softcapping=cap, sliding_window=8,
        max_position_embeddings=64)).eval()
    ids = torch.randint(0, 300, (3, 17))
    mask = torch.ones_like(ids)
    mask[2, 12:] = 0
    labels = ids.clone()
    labels[:, :5] = -100
    labels[2, 12:] = -100
    batch = {"input_ids": ids, "attention_mask": mask, "labels": labels}

    expected = model(**batch).loss
    expected.backward()
    want = {k: p.grad.clone() for k, p in model.named_parameters() if p.grad is not None}
    model.zero_grad()
    with HeadlessLoss(model) as hl:
        hl.chunk = 4  # several chunks
        total, per_row, learned = hl.nll(model, batch)
        (total / learned.sum()).backward()
    assert torch.allclose(total / learned.sum(), expected, atol=1e-5)
    assert torch.allclose(per_row.sum(), total) and learned.tolist() == [12, 12, 7]
    for k, p in model.named_parameters():
        if k in want:
            assert torch.allclose(p.grad, want[k], atol=1e-5), k
    assert model.config.final_logit_softcapping == cap
    assert model(input_ids=ids).logits.shape == (3, 17, 300)
