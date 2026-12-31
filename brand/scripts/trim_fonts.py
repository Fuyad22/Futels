"""Makes the site's font files (public/fonts), their rules (src/app/fonts.css) and their addresses for the pages (src/lib/fonts.ts).

Run from the repo root:  python brand/scripts/trim_fonts.py      (needs: pip install fonttools brotli)

Most visitors are on phones, and every page needs these files before it looks right, so they hold only what the site shows:
  google-sans        text: plain letters, digits, common signs and arrows, weights 400 to 700
  google-sans-flex   headings: the same letters, shapes for 18 px and up (smaller headings use the 18 px shapes)
  google-sans-code   code on the API pages, weights 400 to 600
  tiro-bangla        Bangla, for ordinary computer screens: with the instructions ("hinting") that keep its lines sharp there
  tiro-bangla-phone  the same letters without those instructions, a third smaller. Phones and other fine screens never use them
  tiro-bangla-few    only the word বাংলা and the ৳ sign: all the Bangla that most English pages show
  ...-more, ...-ext  é, ü, ā and so on; a browser fetches them only for a page that shows one

Bangla pages use the text font for the odd English word in a heading (the two look alike at that size), so they need two files:
text and Bangla. English pages need three: text, headings and the few Bangla letters.

The originals are in brand/source, as Google Fonts sends them (the heading font already cut to the weights 400 to 700). A
file's name carries a fingerprint of what is in it, so browsers can keep it for a year (next.config.ts) and still get a
changed one at once. Licence: SIL Open Font License 1.1, public/fonts/*-OFL.txt.
"""
import hashlib
import io
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.varLib.hvar import add_HVAR

SOURCE = Path("brand/source")
OUT = Path("public/fonts")
WEB = "/fonts/"

# Signs that turn up in the site's English text, besides plain ASCII: ° µ ³ × quotes, dashes, • … › € ™ and so on.
SIGNS = [0xA0, 0xA9, 0xAB, 0xB0, 0xB3, 0xB5, 0xB7, 0xBB, 0xD7, 0x2009, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x203A, 0x20AC, 0x2122, 0x2212]
PLAIN = {*range(0x20, 0x7F), *SIGNS}
# ← ↑ → ↓ ↗ are in Google's symbols file; they go into the text file, so a page doesn't fetch 20 KB for one arrow.
ARROWS = [0x2190, 0x2191, 0x2192, 0x2193, 0x2197]

# What the letters can do: kerning, joined letters, accents, and digits of equal width (tabular-nums).
LATIN = ["kern", "ccmp", "liga", "calt", "tnum"]
ACCENTS = [*LATIN, "mark", "mkmk", "locl"]
# Everything Bangla needs to join its letters. Left out: the font's optional letter shapes (ss01 …), which are off unless asked for.
BANGLA = ["abvs", "akhn", "blwf", "blws", "calt", "cjct", "half", "init", "nukt", "pres", "pstf", "psts", "rclt", "rphf", "vatu", "abvm", "blwm", "dist"]


# recalcTimestamp off: the same letters always give the same file, and so the same name.
def read(name: str) -> TTFont:
    return TTFont(SOURCE / name, recalcTimestamp=False)


def again(font: TTFont) -> TTFont:
    """Saved and read again: the next step needs the tables as they are after the last one."""
    font.flavor = None
    data = io.BytesIO()
    font.save(data)
    data.seek(0)
    return TTFont(data, recalcTimestamp=False)


def cut(font: TTFont, characters, features, hinting: bool = True) -> TTFont:
    options = subset.Options()
    options.layout_features = features
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    options.notdef_outline = True
    options.recalc_bounds = False
    options.hinting = hinting
    keep = subset.Subsetter(options)
    keep.populate(unicodes=sorted(characters))
    keep.subset(font)
    return again(font)


def add_signs(font: TTFont, other: TTFont, characters: list[int]) -> TTFont:
    """Copies a few signs over from a sister file (same design, same size of the drawing board, same weights)."""
    assert font["head"].unitsPerEm == other["head"].unitsPerEm
    assert font["avar"].segments == other["avar"].segments
    names = other.getBestCmap()
    order = font.getGlyphOrder()
    glyphs, widths, weights = font["glyf"], font["hmtx"], font["gvar"]
    for code in characters:
        name = names[code]
        new = f"sign{code:04X}"
        assert new not in order and not other["glyf"][name].isComposite()
        order.append(new)
        glyphs.glyphs[new] = other["glyf"][name]
        widths[new] = other["hmtx"][name]
        weights.variations[new] = other["gvar"].variations[name]
        for table in font["cmap"].tables:
            if table.isUnicode():
                table.cmap[code] = new
    font.setGlyphOrder(order)
    glyphs.glyphOrder = order
    font["maxp"].numGlyphs = len(order)
    del font["HVAR"]  # the widths at each weight, made anew with the new signs in it
    add_HVAR(font)
    return again(font)


def ranges(characters) -> str:
    out: list[list[int]] = []
    for c in sorted(characters):
        if out and c == out[-1][1] + 1:
            out[-1][1] = c
        else:
            out.append([c, c])
    return ", ".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in out)


rules: list[str] = []
files: dict[str, str] = {}


def rule(file: str, family: str, weight: str, unicode_range: str) -> str:
    return (
        f'@font-face {{ font-family: "{family}"; src: url("{file}") format("woff2"); font-weight: {weight}; font-style: normal; font-display: swap;\n'
        f"  unicode-range: {unicode_range}; }}"
    )


def ship(font: TTFont, name: str, family: str, weight: str, unicode_range: str | None = None) -> None:
    font.flavor = "woff2"
    data = io.BytesIO()
    font.save(data)
    file = f"{name}.{hashlib.sha256(data.getvalue()).hexdigest()[:8]}.woff2"
    (OUT / file).write_bytes(data.getvalue())
    files[name] = WEB + file
    characters = [c for c in font.getBestCmap() if c >= 0x20]
    rules.append(rule(files[name], family, weight, unicode_range or ranges(characters)))
    print(f"{file}: {len(data.getvalue()) / 1024:.1f} KB, {len(characters)} characters, {len(font.getGlyphOrder())} shapes")


OUT.mkdir(parents=True, exist_ok=True)
for old in OUT.glob("*.woff2"):
    old.unlink()

sans, extended = read("GoogleSans-latin.woff2"), read("GoogleSans-latin-ext.woff2")
letters, extra = set(sans.getBestCmap()), set(extended.getBestCmap())
ship(add_signs(cut(sans, letters & PLAIN, LATIN), read("GoogleSans-symbols.woff2"), ARROWS), "google-sans", "Google Sans", "400 700")
ship(cut(read("GoogleSans-latin.woff2"), letters - PLAIN, ACCENTS), "google-sans-more", "Google Sans", "400 700")
ship(cut(extended, extra - letters, ACCENTS), "google-sans-ext", "Google Sans", "400 700")

BIG = {"opsz": (18, 18, 144)}
heading, accents = read("GoogleSansFlex-headings.woff2"), read("GoogleSansFlex-headings-accents.woff2")
ship(instancer.instantiateVariableFont(cut(heading, heading.getBestCmap(), LATIN), BIG, updateFontNames=False), "google-sans-flex", "Google Sans Flex", "400 700")
ship(instancer.instantiateVariableFont(cut(accents, accents.getBestCmap(), ACCENTS), BIG, updateFontNames=False), "google-sans-flex-more", "Google Sans Flex", "400 700")

code = read("GoogleSansCode-latin.woff2")
ship(instancer.instantiateVariableFont(cut(code, set(code.getBestCmap()) & PLAIN, ["ccmp"]), {"wght": (400, 400, 600)}, updateFontNames=False), "google-sans-code", "Google Sans Code", "400 600")

# Both hold only Bengali characters and say so (unicode-range), so Bangla can lead every font list without touching English letters or digits.
BENGALI = "U+0951-0952, U+0964-0965, U+0980-09FE, U+200C-200D, U+25CC"
ship(read("TiroBangla-bengali.woff2"), "tiro-bangla", "Tiro Bangla", "400", BENGALI)
bangla = read("TiroBangla-bengali.woff2")
ship(cut(bangla, bangla.getBestCmap(), BANGLA, hinting=False), "tiro-bangla-phone", "Tiro Bangla Phone", "400", BENGALI)

# One file under two names: ৳ may stand in any English line, the letters only in the word বাংলা, which must not mix two files.
word, taka = {ord(c) for c in "বাংলা"}, {ord("৳")}
ship(cut(read("TiroBangla-bengali.woff2"), word | taka, BANGLA), "tiro-bangla-few", "Tiro Bangla Word", "400", ranges(word))
rules.append(rule(files["tiro-bangla-few"], "Tiro Taka", "400", ranges(taka)))
# The whole font once more, under names whose range leaves out ৳, for English pages. Safari fetches every file in the list that has the
# letter, not only the first, so one ৳ (which the small file draws) made iPhones fetch the whole font as well.
REST = BENGALI.replace("U+0980-09FE", "U+0980-09F2, U+09F4-09FE")
rules.append(rule(files["tiro-bangla"], "Tiro Bangla Rest", "400", REST))
rules.append(rule(files["tiro-bangla-phone"], "Tiro Bangla Phone Rest", "400", REST))

# Phones, tablets and very fine computer screens. A Windows laptop at 150% still shows the difference, so it keeps the full file.
FINE = "(min-resolution: 2dppx), (-webkit-min-device-pixel-ratio: 2), (pointer: coarse) and (min-resolution: 1.5dppx)"
PLAIN_SCREEN = "(max-resolution: 1.49dppx), (pointer: fine) and (max-resolution: 1.99dppx)"
Path("src/app/fonts.css").write_text(
    "/* Made by brand/scripts/trim_fonts.py, which says what is in each file. Change it there. */\n"
    + "\n".join(rules)
    + "\n/* Arial, stretched to the heading font's size, so nothing moves when that arrives. */\n"
    + '@font-face { font-family: "Google Sans Flex Fallback"; src: local("Arial"); ascent-override: 94.61%; descent-override: 28.01%; line-gap-override: 0%; size-adjust: 102.1%; }\n\n'
    + ":root {\n"
    + '  --font-google-sans: "Google Sans";\n'
    + '  --font-google-sans-flex: "Google Sans Flex", "Google Sans Flex Fallback";\n'
    + '  --font-google-sans-code: "Google Sans Code";\n'
    + '  --tiro: "Tiro Bangla";\n'
    + '  --tiro-rest: "Tiro Bangla Rest";\n'
    + "  --font-bengali: var(--tiro);\n"
    + "}\n"
    + f'@media {FINE} {{ :root {{ --tiro: "Tiro Bangla Phone"; --tiro-rest: "Tiro Bangla Phone Rest"; }} }}\n\n'
    + "/* Bangla pages: English words in headings use the text font, so the heading font isn't fetched for a word or two. */\n"
    + ".futels-marketing:lang(bn) { --font-google-sans-flex: var(--font-google-sans); }\n"
    + "/* English pages: ৳ and the word বাংলা come from the small file; other Bangla still brings the whole font. */\n"
    + '.futels-marketing:lang(en) { --font-bengali: "Tiro Taka", var(--tiro-rest); }\n'
    + '.futels-marketing:lang(en) [hreflang="bn"] { font-family: "Tiro Bangla Word", var(--font-google-sans), sans-serif; }\n',
    encoding="utf-8", newline="\n",
)


def one_rule(media):
    """The same rule with "or" for its commas: React puts it in a header for some pages, and writes a comma there as %2C, which browsers don't read."""
    return " or ".join(f"({part})" if " and " in part else part for part in media.split(", "))


Path("src/lib/fonts.ts").write_text(
    "// Made by brand/scripts/trim_fonts.py. The files the first screen needs, for the pages to ask for early.\n"
    + "// Which Bangla file a screen uses is decided in the same way in src/app/fonts.css.\n"
    + f'export const TEXT_FONT = "{files["google-sans"]}";\n'
    + f'export const HEADING_FONT = "{files["google-sans-flex"]}";\n'
    + f'export const WORD_FONT = "{files["tiro-bangla-few"]}"; // বাংলা in the menu of English pages, and ৳\n'
    + f'export const BANGLA_FONTS = [\n  {{ href: "{files["tiro-bangla-phone"]}", media: "{one_rule(FINE)}" }},\n  {{ href: "{files["tiro-bangla"]}", media: "{one_rule(PLAIN_SCREEN)}" }},\n];\n',
    encoding="utf-8", newline="\n",
)
