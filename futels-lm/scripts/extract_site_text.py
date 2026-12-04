"""Collect the Bangla and English sentences written for the Futels website (this repo's src/)
as one {"text": ...} line per sentence (so prepare.py can hold whole sentences out for
validation), a small demo corpus that Futels owns.

  python scripts/extract_site_text.py --src ../src --out data/raw/futels-site.jsonl

It keeps string literals and JSX text that read like sentences and drops code-like strings
(class names, paths, URLs). It is a few hundred kilobytes: enough to test the pipeline end to end,
far too little to teach a model a language.
"""

from __future__ import annotations

import argparse
import json
import re
import unicodedata
from pathlib import Path

STRING = re.compile(r'"((?:[^"\\\n]|\\.){12,})"|\'((?:[^\'\\\n]|\\.){12,})\'|`([^`$]{12,})`')
JSX_TEXT = re.compile(r">\s*([^<>{}]{12,}?)\s*<")
BANGLA = re.compile(r"[ঀ-৿]")
CODE_LIKE = re.compile(r"(https?://|www\.|\.(tsx?|css|js|png|svg|json)\b|^[/#@.]|[{};=]|=>|\b(px|rem|var)\b|^[a-z0-9-]+( [a-z0-9:/\[\]-]+)*$)")


def looks_like_prose(s: str) -> bool:
    s = s.strip()
    if len(s) < 12 or CODE_LIKE.search(s):
        return False
    words = s.split()
    if BANGLA.search(s):
        return len(words) >= 2
    # English: several words, starting with a capital or digit, mostly letters.
    letters = sum(c.isalpha() for c in s)
    return len(words) >= 4 and (s[0].isupper() or s[0].isdigit()) and letters / len(s) > 0.6


def extract(path: Path) -> list[str]:
    text = path.read_text(encoding="utf-8", errors="replace")
    found = []
    for m in STRING.finditer(text):
        s = next(g for g in m.groups() if g is not None)
        found.append(s.replace("\\'", "'").replace('\\"', '"').replace("\\n", " "))
    for m in JSX_TEXT.finditer(text):
        found.append(" ".join(m.group(1).split()))
    return [s.strip() for s in found if looks_like_prose(s)]


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--src", default=str(Path(__file__).resolve().parents[2] / "src"))
    ap.add_argument("--out", default="data/raw/futels-site.jsonl")
    args = ap.parse_args()

    seen, lines = set(), []
    for f in sorted(Path(args.src).rglob("*")):
        if f.suffix in {".ts", ".tsx", ".md"} and f.is_file():
            for s in extract(f):
                s = unicodedata.normalize("NFC", s)
                if s not in seen:
                    seen.add(s)
                    lines.append(s)
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("".join(json.dumps({"text": s}, ensure_ascii=False) + "\n" for s in lines), encoding="utf-8")
    bn = sum(1 for s in lines if BANGLA.search(s))
    print(f"{len(lines)} sentences ({bn} Bangla, {len(lines) - bn} English), "
          f"{sum(map(len, lines)):,} characters -> {out}")


if __name__ == "__main__":
    main()
