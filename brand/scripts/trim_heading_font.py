"""Makes the two files of the site's heading font, Google Sans Flex, in src/fonts.

Run from the repo root:  python brand/scripts/trim_heading_font.py      (needs: pip install fonttools brotli)

Google's file for Latin letters is 133 KB, because it holds every weight from 1 to 1000 and shapes for every size. The
site's headings use weights 400 to 700 at 15 px and up, so these keep only that part:
  google-sans-flex.woff2          plain letters, digits and common signs: all that nearly every page needs
  google-sans-flex-accents.woff2  the rest of the same file (é, ü, ½ ...), which browsers fetch only for a page that shows one
Both are listed in src/app/layout.tsx under one font name, with the character ranges printed at the end.
The font is under the SIL Open Font License 1.1 (src/fonts/GoogleSansFlex-OFL.txt).
"""
import io
import re
import urllib.request
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

CSS = "https://fonts.googleapis.com/css2?family=Google+Sans+Flex:opsz,wght@1..144,1..1000&display=swap"
BROWSER = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36"}
OUT = Path("src/fonts")
# Lowest, default and highest value of each axis: the font's weight, and the size its shapes are drawn for.
AXES = {"wght": (400, 400, 700), "opsz": (12, 18, 144)}
# Kerning, accents, joined letters and the kinds of digits. Left out: fractions, slashed zero and alternate letters, which the site doesn't use.
FEATURES = ["kern", "mark", "mkmk", "ccmp", "liga", "calt", "locl", "tnum", "pnum", "lnum"]
# Signs that turn up in English text, besides plain ASCII: quotes, dashes, • … € ™ and so on.
SIGNS = [0xA0, 0xA9, 0xAB, 0xB7, 0xBB, 0xD7, 0x2009, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x20AC, 0x2122, 0x2212]


def download() -> bytes:
    css = urllib.request.urlopen(urllib.request.Request(CSS, headers=BROWSER)).read().decode()
    latin = css.split("/* latin */")[1]
    return urllib.request.urlopen(re.search(r"url\((https://[^)]+\.woff2)\)", latin).group(1)).read()


def trimmed(source: bytes, characters: list[int], name: str) -> None:
    font = TTFont(io.BytesIO(source))
    options = subset.Options()
    options.layout_features = FEATURES
    options.name_IDs = ["*"]
    options.notdef_outline = True
    options.recalc_bounds = False
    keep = subset.Subsetter(options)
    keep.populate(unicodes=characters)
    keep.subset(font)
    between = io.BytesIO()  # saved and read again: the next step needs the tables as they are after the cut
    font.save(between)
    between.seek(0)
    font = instancer.instantiateVariableFont(TTFont(between), AXES, updateFontNames=False)
    font.flavor = "woff2"
    font.save(OUT / name)
    print(f"{name}: {(OUT / name).stat().st_size / 1024:.1f} KB, {len(font.getBestCmap())} characters")


def ranges(characters: list[int]) -> str:
    out: list[list[int]] = []
    for c in sorted(characters):
        if out and c == out[-1][1] + 1:
            out[-1][1] = c
        else:
            out.append([c, c])
    return ", ".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in out)


source = download()
available = set(TTFont(io.BytesIO(source)).getBestCmap())
plain = sorted(available & {*range(0x20, 0x7F), *SIGNS})
rest = sorted(available - set(plain))
trimmed(source, plain, "google-sans-flex.woff2")
trimmed(source, rest, "google-sans-flex-accents.woff2")
print("unicode-range, plain:  ", ranges(plain))
print("unicode-range, accents:", ranges(rest))
