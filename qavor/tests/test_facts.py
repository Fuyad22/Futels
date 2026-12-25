"""The facts sheet (data/chat-built-on/futels-facts.txt) against the website it was written from.

Futels AI (Track B) gets the sheet first with every request (scripts/sft_lora.py, scripts/evaluate_hf.py --facts),
so when a fact changes on the site it has to change in the sheet too, and in the training examples that state it
(data/chat/draft/futels.jsonl). These tests compare the facts most likely to change with the site's own source
files (src/lib/docs.ts, store.ts, products.ts) and say what to update when they disagree. They are skipped where
only qavor/ is checked out (the training image).
"""
import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT.parent / "src" / "lib"
SHEET = (ROOT / "data/chat-built-on/futels-facts.txt").read_text(encoding="utf-8")
FIX = "update data/chat-built-on/futels-facts.txt and the drafts in data/chat/draft/futels.jsonl"
site = pytest.mark.skipif(not (SITE / "docs.ts").exists(), reason="the website's source is not checked out")


def read(name: str) -> str:
    return (SITE / name).read_text(encoding="utf-8")


def answers() -> list[str]:
    rows = [json.loads(line) for line in (ROOT / "data/chat/draft/futels.jsonl").read_text(encoding="utf-8").splitlines()
            if line.strip()]
    return [m["content"] for r in rows for m in r["messages"] if m["role"] == "assistant"]


def test_the_sheet_is_dated_short_and_names_its_base():
    assert "{base}" in SHEET and re.search(r"checked on \d{1,2} \w+ 20\d\d", SHEET)
    assert len(SHEET) < 4000, "the sheet goes with every request (about 800 Gemma tokens): keep it short"


@site
def test_contact_details_match_the_help_guides():
    docs = read("docs.ts")
    email = re.search(r'const SUPPORT = "([^"]+)"', docs).group(1)
    assert email in SHEET, f"the help guides give {email} for support: {FIX}"
    days = re.search(r"reply within (\d+) working days", docs).group(1)
    assert f"reply within {days} working days" in SHEET, f"the help guides say {days} working days: {FIX}"
    for path in re.findall(r"futels\.com(/[A-Za-z0-9/_-]*[A-Za-z0-9])", SHEET):
        assert f"({path})" in docs or f'"{path}"' in docs, f"futels.com{path} is not a page the help guides link to"


@site
def test_what_the_guides_say_about_products_is_in_the_sheet():
    docs = read("docs.ts")
    pairs = [  # (words in the help guides, the same fact in the sheet)
        ("Futels Android apps are not in the Play Store yet", "not in the Play Store yet"),
        ("The Android app doesn’t have the photo check yet", "not in the Android app yet"),
        ("its first guess is right about a third of the time", "about a third of the time"),
        ("among the few it shows more than half the time", "more than half the time"),
        ("call the Krishi call centre on 16123", "call 16123"),
        ("you must be 18 or over", "18 or over"),
        ("Android 7 or newer", "Futels Shield (Android 7 or newer)"),
        ("These are not official warnings", "Its alerts are not official"),
        ("Nobody can honestly promise first place on Google", "No promise of first place on Google"),
    ]
    for guide, sheet in pairs:
        assert guide in docs, f"the help guides no longer say “{guide}”: check the sheet's “{sheet}”, then {FIX}"
        assert sheet in SHEET, f"the sheet lost “{sheet}”"


@site
def test_every_product_and_paid_price_is_in_the_sheet():
    products = read("products.ts")
    names = re.findall(r'name: "(Futels [^"]+)"', products)
    assert len(names) >= 10
    for name in names:
        assert name in SHEET, f"{name} is on the site but not in the facts sheet: {FIX}"
    store = read("store.ts")
    assert "PAYMENTS_LIVE = false" in store, f"online payment is live now: change the sheet's Prices line, then {FIX}"
    apps = re.split(r"\n\s+slug: \"", store)[1:]
    assert len(apps) >= 6
    for app in apps:
        name = re.search(r'name: "([^"]+)"', app).group(1).removesuffix(" check")
        assert name in SHEET, f"{name} is in the Store but not in the facts sheet: {FIX}"
        month = int(re.search(r"priceBdt: (\d+)", app).group(1))
        if month:
            assert f"৳{month:,} a month" in SHEET, f"{name} costs ৳{month:,} a month in the Store: {FIX}"
            year = re.search(r"yearlyBdt: (\d+)", app)
            assert not year or f"৳{int(year.group(1)):,} a year" in SHEET, f"{name}'s yearly price changed: {FIX}"
            assert "First month free" not in app or "First month free" in SHEET


def test_the_futels_drafts_state_only_what_the_sheet_says():
    """Contact addresses, pages and prices in the training answers all come from the sheet."""
    bn_digits = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")
    for text in answers():
        for email in re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+\w", text):
            assert email in SHEET, f"a draft gives {email}, which the sheet does not: {text[:80]}"
        for path in re.findall(r"futels\.com(/[A-Za-z0-9/_-]*[A-Za-z0-9])", text):
            assert f"futels.com{path}" in SHEET, f"a draft links futels.com{path}, which the sheet does not"
        for amount in re.findall(r"৳([\d,]+)", text) + re.findall(r"([০-৯,]+) টাকা", text):
            taka = f"৳{int(amount.translate(bn_digits).replace(',', '')):,}"
            assert taka in SHEET, f"a draft gives {taka}, which the sheet does not: {text[:80]}"
