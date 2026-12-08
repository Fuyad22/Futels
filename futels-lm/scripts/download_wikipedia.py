"""Download a Wikipedia language edition (Bangla by default) as training text.

  pip install -r requirements-data.txt
  python scripts/download_wikipedia.py                      # Bangla, snapshot 2023-11-01
  python scripts/download_wikipedia.py --lang en --max-articles 50000

Source: the "wikimedia/wikipedia" dataset on Hugging Face (plain text of each article, made from
the official Wikimedia dumps). Licence: CC BY-SA 3.0 and GFDL. CC BY-SA requires attribution and
share-alike for redistributed text; the file sources.json written next to the text records
the source, licence and snapshot so it can be cited.

Writes data/raw/wikipedia-<lang>/articles.jsonl, one {"text", "title", "url"} per line, after:
NFC normalisation, removing empty "( )" and "(; " leftovers, dropping exact duplicates and articles shorter than --min-chars (mostly
one-line stubs and lists).
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
import unicodedata
import urllib.request
from pathlib import Path

API = "https://huggingface.co/api/datasets/wikimedia/wikipedia/tree/main/{config}"
FILE = "https://huggingface.co/datasets/wikimedia/wikipedia/resolve/main/{path}"
LICENCE = "CC BY-SA 3.0 and GFDL (Wikipedia text)"
# Leftovers of removed pronunciations/templates: "(; born ...)" -> "(born ...)", "()" -> "".
EMPTY_PAREN_START = re.compile(r"\(\s*[;,]\s*")
EMPTY_PARENS = re.compile(r"\s*\(\s*\)")


def clean(text: str) -> str:
    text = unicodedata.normalize("NFC", text or "")
    text = EMPTY_PARENS.sub("", EMPTY_PAREN_START.sub("(", text))
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def fetch_json(url: str):
    with urllib.request.urlopen(url, timeout=60) as r:
        return json.load(r)


def download(url: str, dest: Path, size: int, sha256: str) -> None:
    """Downloads to dest (resuming a partial file) and checks the SHA-256 published for it."""
    part = dest.with_suffix(dest.suffix + ".part")
    if dest.exists() and dest.stat().st_size == size:
        return
    have = part.stat().st_size if part.exists() else 0
    req = urllib.request.Request(url, headers={"Range": f"bytes={have}-"} if have else {})
    with urllib.request.urlopen(req, timeout=120) as r, part.open("ab" if have else "wb") as f:
        if have and r.status != 206:  # server ignored the range: start over
            f.truncate(0)
        done = f.tell()
        while chunk := r.read(1 << 20):
            f.write(chunk)
            done += len(chunk)
            print(f"\r  {dest.name}: {done / 1e6:,.0f} / {size / 1e6:,.0f} MB", end="", file=sys.stderr)
    print(file=sys.stderr)
    h = hashlib.sha256()
    with part.open("rb") as f:
        while chunk := f.read(1 << 22):
            h.update(chunk)
    if h.hexdigest() != sha256:
        part.unlink()
        raise SystemExit(f"{dest.name}: checksum does not match; deleted, run again")
    part.replace(dest)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--lang", default="bn")
    ap.add_argument("--snapshot", default="20231101")
    ap.add_argument("--out", default=None, help="default: data/raw/wikipedia-<lang>")
    ap.add_argument("--min-chars", type=int, default=300)
    ap.add_argument("--max-articles", type=int, default=0, help="0 = all")
    args = ap.parse_args()

    import pyarrow.parquet as pq  # only this script needs it (requirements-data.txt)

    config = f"{args.snapshot}.{args.lang}"
    out = Path(args.out or f"data/raw/wikipedia-{args.lang}")
    cache = Path("data/cache") / f"wikipedia-{config}"
    out.mkdir(parents=True, exist_ok=True)
    cache.mkdir(parents=True, exist_ok=True)

    files = [f for f in fetch_json(API.format(config=config)) if f["path"].endswith(".parquet")]
    if not files:
        raise SystemExit(f"no files for {config}; check --lang and --snapshot")
    print(f"{config}: {len(files)} files, {sum(f['size'] for f in files) / 1e6:,.0f} MB in all "
          f"(files are fetched one at a time, only until --max-articles is reached)")

    seen: set[bytes] = set()
    kept = short = dupes = chars = 0
    with (out / "articles.jsonl").open("w", encoding="utf-8") as w:
        for f in files:
            local = cache / Path(f["path"]).name
            download(FILE.format(path=f["path"]), local, f["size"], f["lfs"]["oid"])
            rows = (r for b in pq.ParquetFile(local).iter_batches(batch_size=2000, columns=["title", "text", "url"])
                    for r in b.to_pylist())
            for row in rows:
                text = clean(row["text"])
                if len(text) < args.min_chars:
                    short += 1
                    continue
                key = hashlib.sha256(text.encode("utf-8")).digest()
                if key in seen:
                    dupes += 1
                    continue
                seen.add(key)
                w.write(json.dumps({"text": text, "title": row["title"], "url": row["url"]}, ensure_ascii=False) + "\n")
                kept += 1
                chars += len(text)
                if args.max_articles and kept >= args.max_articles:
                    break
            if args.max_articles and kept >= args.max_articles:
                break

    sources = {
        "name": f"Wikipedia ({args.lang}), snapshot {args.snapshot}",
        "dataset": "https://huggingface.co/datasets/wikimedia/wikipedia",
        "config": config,
        "licence": LICENCE,
        "attribution": "Text from Wikipedia contributors, https://www.wikipedia.org/",
        "articles": kept,
        "characters": chars,
        "dropped_short": short,
        "dropped_duplicates": dupes,
        "min_chars": args.min_chars,
    }
    (out / "sources.json").write_text(json.dumps(sources, indent=2, ensure_ascii=False))
    print(json.dumps(sources, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
