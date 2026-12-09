"""Check, review and count chat examples (.jsonl, one conversation per line).

  python scripts/chat_data.py check data/chat/draft
  python scripts/chat_data.py check data/chat/draft --tokenizer data/tokens/wiki-bn-en/tokenizer.json
  python scripts/chat_data.py export data/chat/draft review.csv     # for Google Sheets / Excel
  python scripts/chat_data.py import review.csv data/chat/draft      # write reviewers' edits back

Each line: {"id", "category", "lang", "reviewed": true|false, "messages": [{"role", "content"}]}.
Only "messages" is needed for training; the rest is for the people checking the examples.

In the spreadsheet, a conversation is one cell, each turn starting on its own line with
[system], [user] or [assistant]. Reviewers fix the text, set "reviewed" to TRUE, and can delete a
row's conversation to drop the example (put "DELETE" in the conversation cell).
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

ROLES = ("system", "user", "assistant")
BANGLA = re.compile(r"[ঀ-৿]")
TURN = re.compile(r"^\[(system|user|assistant)\]\s*$", re.M)


def files_in(path: Path) -> list[Path]:
    return sorted(path.glob("*.jsonl")) if path.is_dir() else [path]


def load(path: Path) -> list[tuple[Path, int, dict]]:
    rows = []
    for f in files_in(path):
        for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            if line.strip():
                rows.append((f, n, json.loads(line)))
    return rows


def problems(row: dict) -> list[str]:
    out = []
    msgs = row.get("messages")
    if not isinstance(msgs, list) or not msgs:
        return ["no messages"]
    roles = [m.get("role") for m in msgs]
    if any(r not in ROLES for r in roles):
        out.append(f"unknown role in {roles}")
    if "system" in roles[1:]:
        out.append("a system message may only come first")
    turns = [r for r in roles if r != "system"]
    if turns[:1] != ["user"]:
        out.append("the first turn must be the user's")
    if turns[-1:] != ["assistant"]:
        out.append("the last turn must be the assistant's")
    if any(a == b for a, b in zip(turns, turns[1:])):
        out.append("user and assistant must take turns")
    for m in msgs:
        c = m.get("content", "")
        if not c.strip():
            out.append(f"empty {m.get('role')} message")
        elif c != unicodedata.normalize("NFC", c):
            out.append(f"{m.get('role')} message is not NFC-normalised")
        elif re.search(r"<\|[a-z]+\|>", c):
            out.append("contains a control token such as <|end|>")
    first_user = next((m["content"] for m in msgs if m.get("role") == "user"), "")
    lang = row.get("lang")
    if lang == "bn" and not BANGLA.search(first_user):
        out.append("lang is bn but the user's message has no Bangla")
    if lang == "en" and BANGLA.search(first_user) and not re.search(r"(?i)translat", first_user):
        out.append("lang is en but the user's message is in Bangla")
    return out


def cmd_check(args) -> None:
    rows = load(Path(args.path))
    ids = Counter(r.get("id") for _, _, r in rows)
    bad = 0
    for f, n, r in rows:
        errs = problems(r)
        if ids[r.get("id")] > 1:
            errs.append(f"duplicate id {r.get('id')}")
        for e in errs:
            print(f"{f.name}:{n} ({r.get('id')}): {e}")
        bad += bool(errs)
    by = Counter((r.get("category"), r.get("lang")) for _, _, r in rows)
    cats = sorted({c for c, _ in by})
    print(f"\n{'category':<10} {'bn':>4} {'en':>4}")
    for c in cats:
        print(f"{c:<10} {by[(c, 'bn')]:>4} {by[(c, 'en')]:>4}")
    print(f"{'total':<10} {sum(v for (c, l), v in by.items() if l == 'bn'):>4} "
          f"{sum(v for (c, l), v in by.items() if l == 'en'):>4}   = {len(rows)} conversations, "
          f"{sum(1 for *_, r in rows if r.get('reviewed'))} reviewed, "
          f"{sum(1 for *_, r in rows if len(r.get('messages', [])) > 2)} with more than one turn")
    if args.tokenizer:
        from futels_lm.tokenizer import FutelsTokenizer
        tok = FutelsTokenizer(args.tokenizer)
        lens = sorted(len(tok.chat_ids(r["messages"])[0]) for *_, r in rows)
        print(f"tokens per conversation: median {lens[len(lens) // 2]}, longest {lens[-1]}, "
              f"total {sum(lens):,} ({sum(1 for x in lens if x > args.context)} longer than {args.context})")
    if bad:
        raise SystemExit(f"\n{bad} conversation(s) with problems")
    print("no problems found")


def to_cell(msgs: list[dict]) -> str:
    return "\n".join(f"[{m['role']}]\n{m['content']}" for m in msgs)


def from_cell(text: str) -> list[dict]:
    parts = TURN.split(text.replace("\r\n", "\n"))
    if parts[0].strip():
        raise ValueError("text before the first [user]/[assistant]/[system] line")
    return [{"role": role, "content": unicodedata.normalize("NFC", body.strip())}
            for role, body in zip(parts[1::2], parts[2::2])]


def cmd_export(args) -> None:
    rows = load(Path(args.path))
    with open(args.csv, "w", encoding="utf-8-sig", newline="") as f:  # BOM: Excel reads Bangla right
        w = csv.writer(f)
        w.writerow(["id", "category", "lang", "reviewed", "conversation", "notes"])
        for _, _, r in rows:
            w.writerow([r["id"], r.get("category", ""), r.get("lang", ""),
                        "TRUE" if r.get("reviewed") else "FALSE", to_cell(r["messages"]), r.get("notes", "")])
    print(f"{len(rows)} conversations -> {args.csv}")


def cmd_import(args) -> None:
    path = Path(args.path)
    rows = load(path)
    by_id = {r["id"]: (f, r) for f, _, r in rows}
    changed = dropped = 0
    errors = []
    with open(args.csv, encoding="utf-8-sig", newline="") as f:
        for line_no, rec in enumerate(csv.DictReader(f), 2):
            rid = rec["id"].strip()
            if rid not in by_id:
                errors.append(f"row {line_no}: unknown id {rid!r}")
                continue
            _, r = by_id[rid]
            if rec["conversation"].strip().upper() == "DELETE":
                r["_delete"] = True
                dropped += 1
                continue
            try:
                msgs = from_cell(rec["conversation"])
            except ValueError as e:
                errors.append(f"row {line_no} ({rid}): {e}")
                continue
            new = {**r, "messages": msgs, "reviewed": rec["reviewed"].strip().upper() in ("TRUE", "YES", "1")}
            if rec.get("notes", "").strip():
                new["notes"] = rec["notes"].strip()
            errs = problems(new)
            if errs:
                errors.append(f"row {line_no} ({rid}): " + "; ".join(errs))
                continue
            if new != r:
                changed += 1
                r.clear()
                r.update(new)
    if errors:
        raise SystemExit("nothing written; fix these rows first:\n" + "\n".join(errors))
    for f in files_in(path):
        keep = [r for g, _, r in rows if g == f and not r.get("_delete")]
        f.write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in keep), encoding="utf-8")
    print(f"{changed} conversations updated, {dropped} deleted")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("check")
    p.add_argument("path")
    p.add_argument("--tokenizer")
    p.add_argument("--context", type=int, default=1024)
    p = sub.add_parser("export")
    p.add_argument("path")
    p.add_argument("csv")
    p = sub.add_parser("import")
    p.add_argument("csv")
    p.add_argument("path")
    args = ap.parse_args()
    {"check": cmd_check, "export": cmd_export, "import": cmd_import}[args.cmd](args)


if __name__ == "__main__":
    main()
