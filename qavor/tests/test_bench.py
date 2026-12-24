"""scripts/bench_bn.py's translation test (FLORES) and adapters, on CPU with a tiny random model, the repo's
own tokenizer and a tiny archive shaped like FLORES-200's, so nothing is downloaded."""

import io
import json
import subprocess
import sys
import tarfile
from pathlib import Path

import pytest

pytest.importorskip("peft")
pytest.importorskip("sacrebleu")
import torch  # noqa: E402
from transformers import PreTrainedTokenizerFast, Qwen2Config, Qwen2ForCausalLM  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import bench_bn  # noqa: E402

GEMMA_LIKE = (
    "{{ bos_token }}{% for m in messages %}"
    "{{ '<|turn>' + ('model' if m.role == 'assistant' else m.role) + '\\n' + (m.content | trim) + '<turn|>\\n' }}"
    "{% endfor %}{% if add_generation_prompt %}{{ '<|turn>model\\n' }}{% endif %}")

BN = ["আমি ভাত খাই।", "আজ বৃষ্টি হবে।", "ঢাকা বাংলাদেশের রাজধানী।", "সে স্কুলে যায়।", "নদীটা অনেক বড়।"]
EN = ["I eat rice.", "It will rain today.", "Dhaka is the capital of Bangladesh.", "She goes to school.",
      "The river is very big."]


def tokenizer() -> PreTrainedTokenizerFast:
    tok = PreTrainedTokenizerFast(tokenizer_file=str(ROOT / "tokenizers/qavor-49k/tokenizer.json"))
    tok.add_special_tokens({"additional_special_tokens": ["<|im_start|>", "<|im_end|>", "<|turn>", "<turn|>"],
                            "eos_token": "<|im_end|>", "bos_token": "<bos>", "pad_token": "<|endoftext|>"})
    tok.chat_template = GEMMA_LIKE
    return tok


def tiny_model(tmp_path: Path) -> Path:
    tok = tokenizer()
    torch.manual_seed(0)
    cfg = Qwen2Config(vocab_size=len(tok), hidden_size=32, intermediate_size=64, num_hidden_layers=2,
                      num_attention_heads=2, num_key_value_heads=1, max_position_embeddings=1024,
                      tie_word_embeddings=True, eos_token_id=tok.eos_token_id, pad_token_id=tok.pad_token_id)
    base = tmp_path / "tiny"
    Qwen2ForCausalLM(cfg).save_pretrained(base)
    tok.save_pretrained(base)
    return base


def tiny_adapter(base: Path, tmp_path: Path) -> Path:
    """A LoRA adapter with random weights (not zeros), so merging it changes the model."""
    from peft import LoraConfig, get_peft_model

    torch.manual_seed(1)
    model = get_peft_model(Qwen2ForCausalLM.from_pretrained(base),
                           LoraConfig(r=4, lora_alpha=8, target_modules=["q_proj", "v_proj"], init_lora_weights=False))
    out = tmp_path / "adapter"
    model.save_pretrained(out)
    tokenizer().save_pretrained(out)
    return out


def flores_archive(tmp_path: Path) -> Path:
    path = tmp_path / "flores200_dataset.tar.gz"
    with tarfile.open(path, "w:gz") as tar:
        for split in ("dev", "devtest"):
            for code, lines in (("ben_Beng", BN), ("eng_Latn", EN)):
                data = ("\n".join(lines) + "\n").encode("utf-8")
                info = tarfile.TarInfo(f"flores200_dataset/{split}/{code}.{split}")
                info.size = len(data)
                tar.addfile(info, io.BytesIO(data))
    return path


def test_model_specs():
    assert bench_bn.parse_spec("google/gemma-4-E2B") == ("google/gemma-4-E2B", "google/gemma-4-E2B", None, "", "")
    assert bench_bn.parse_spec("G=google/gemma-4-E2B@float32") == ("G", "google/gemma-4-E2B", None, "float32", "")
    assert bench_bn.parse_spec("Futels AI (built on Gemma 4)=google/gemma-4-E4B-it+/kaggle/input/x/adapter@float16,chat") \
        == ("Futels AI (built on Gemma 4)", "google/gemma-4-E4B-it", "/kaggle/input/x/adapter", "float16", "chat")
    assert bench_bn.parse_spec("Q=qavor:out/mini/best@raw")[1:] == ("qavor:out/mini/best", None, "", "raw")


def test_the_translation_is_taken_out_of_the_reply():
    cases = [("আমি ভাত খাই।", "আমি ভাত খাই।"),
             ("Here is the translation:\n\nI eat rice.\n\nNote: this is informal.", "I eat rice."),
             ("Translation: I eat rice.", "I eat rice."),
             ("**অনুবাদ:** আমি ভাত খাই।", "আমি ভাত খাই।"),
             ("অনুবাদটি হলো:\nআমি ভাত খাই।", "আমি ভাত খাই।"),
             ('"I eat rice."', "I eat rice."),
             ('"We have mice," he said.', '"We have mice," he said.'),  # quotes that belong to the sentence stay
             ("<think>Let me see.</think>I eat rice.", "I eat rice."),
             (" I eat rice.\nEnglish: She goes to school.", "I eat rice."),  # a base model going on past the line
             ("", "")]
    for reply, want in cases:
        assert bench_bn.clean_translation(reply) == want, reply


def test_flores_gives_the_same_sentences_in_both_languages(tmp_path):
    rows = bench_bn.flores("devtest", flores_archive(tmp_path))
    assert rows == {"bn": BN, "en": EN}
    with pytest.raises(FileNotFoundError):
        bench_bn.flores("test", flores_archive(tmp_path))


def test_an_adapter_is_merged_and_makes_a_chat_model(tmp_path):
    from peft import PeftModel

    base = tiny_model(tmp_path)
    adapter = tiny_adapter(base, tmp_path)
    ids = torch.tensor([tokenizer()("আমি ভাত খাই। I eat rice.").input_ids])
    with torch.no_grad():
        plain = Qwen2ForCausalLM.from_pretrained(base).eval()(input_ids=ids).logits
        want = PeftModel.from_pretrained(Qwen2ForCausalLM.from_pretrained(base), adapter).eval()(input_ids=ids).logits
        m = bench_bn.HFModel(str(base), "float32", str(adapter))
        got = m.logits(ids, torch.ones_like(ids))
    assert torch.allclose(got, want, atol=1e-4) and not torch.allclose(got, plain, atol=1e-3)
    assert m.chat  # an adapter and a chat template
    assert not bench_bn.HFModel(str(base), "float32").chat  # "tiny" does not look like a chat model's name
    assert bench_bn.HFModel(str(base), "float32", mode="chat").chat
    assert not bench_bn.HFModel(str(base), "float32", str(adapter), mode="raw").chat


def test_translation_scores_chat_and_base_models(tmp_path):
    base = tiny_model(tmp_path)
    adapter = tiny_adapter(base, tmp_path)
    out = tmp_path / "bench.json"
    r = subprocess.run(
        [sys.executable, "scripts/bench_bn.py", "--out", str(out), "--tasks", "flores", "--limit", "3", "--batch", "2",
         "--flores-archive", str(flores_archive(tmp_path)),
         "--model", f"Tiny chat={base}+{adapter}@float32", "--model", f"Tiny text={base}@float32,raw"],
        cwd=ROOT, capture_output=True, text=True, encoding="utf-8", env={**__import__("os").environ,
                                                                          "PYTHONIOENCODING": "utf-8"})
    assert r.returncode == 0, r.stdout[-3000:] + r.stderr[-3000:]
    results = json.loads(out.read_text(encoding="utf-8"))
    chat, text = results["Tiny chat"], results["Tiny text"]
    assert "error" not in chat and "error" not in text, (chat.get("error"), text.get("error"))
    assert chat["asked_as"] == "chat" and chat["adapter"] == str(adapter) and text["asked_as"] == "text"
    for row, prompt in ((chat, "chat"), (text, "3-shot")):
        for lang in ("bn", "en"):
            res = row[f"flores_{lang}"]
            assert res["n"] == 3 and res["prompt"] == prompt and 0 <= res["chrf++"] <= 100
            assert [e["reference"] for e in res["examples"]] == (BN if lang == "bn" else EN)[:3]
    md = out.with_suffix(".md").read_text(encoding="utf-8")
    assert "FLORES into bn (chrF++)" in md and "MMLU" not in md  # only the tests that ran get a column
