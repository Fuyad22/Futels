"""Track B pieces on CPU: which tokens are learned (scripts/hf_chat.py), the LoRA trainer
(scripts/sft_lora.py) and the test-set scorer for Hugging Face models (scripts/evaluate_hf.py), with a
tiny random model and the repo's own tokenizer, so nothing is downloaded."""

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


def test_train_and_score_a_tiny_model(tmp_path):
    tok = tokenizer(QWEN_LIKE)
    cfg = Qwen2Config(vocab_size=len(tok), hidden_size=32, intermediate_size=64, num_hidden_layers=2,
                      num_attention_heads=2, num_key_value_heads=1, max_position_embeddings=1024,
                      tie_word_embeddings=True, eos_token_id=tok.eos_token_id, pad_token_id=tok.pad_token_id)
    base = tmp_path / "tiny"
    Qwen2ForCausalLM(cfg).save_pretrained(base)
    tok.save_pretrained(base)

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


def test_a_test_prompt_in_the_training_data_stops_training(tmp_path):
    leak = tmp_path / "leak.jsonl"
    leak.write_text(json.dumps({"messages": [{"role": "user", "content": "Who made you?"},
                                             {"role": "assistant", "content": "Futels."}]}) + "\n", encoding="utf-8")
    r = run("scripts/sft_lora.py", "--base", "unused", "--out", tmp_path / "out", "--built-on", "X",
            "--built-on-bn", "X", "--aya-bn", "0", "--aya-en", "0", "--chat", leak)
    assert r.returncode != 0 and "eval-futels-en-08" in r.stderr
