"""Builds the Futels logo kit's SVG files (lettering outlined, so no font is needed to open them).

Run from the repo root:  python brand/scripts/build_logo_kit.py
Then render PNGs with:    node brand/scripts/render_pngs.mjs   (needs headless Chrome on :9333)

Needs: pip install fonttools brotli uharfbuzz
"""
import io
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

BRAND = Path(__file__).resolve().parents[1]
FONT = BRAND / "source" / "GoogleSansFlex-variable.woff2"
KIT = BRAND / "Futels-Logo-Kit"
SVG = KIT / "svg"
WATERMARK = KIT / "watermark"
for folder in (SVG, WATERMARK):
    folder.mkdir(parents=True, exist_ok=True)

INK, WHITE = "#121212", "#FFFFFF"
# Same grid as src/components/logo.tsx (52x56, corner radius 6.5).
BLOCKS = [
    (0, 0, 17, 56, "#C97A22"),   # stem, brass
    (21, 0, 31, 17, "#E1512B"),  # top bar, vermilion
    (21, 21, 21, 17, "#5C7C6E"), # middle bar, sage
]
MARK_W, MARK_H, MARK_R = 52, 56, 6.5

# Same type settings as the site's Wordmark: Google Sans Flex weight 680, tracking
# -0.03em, mark 0.92em tall with a 0.28em gap; optical size pinned to the nav size.
WEIGHT, OPSZ, TRACK, MARK_EM, GAP_EM = 680, 20, -0.03, 0.92, 0.28
F = 100.0  # font size in SVG units

font = TTFont(str(FONT))
font.flavor = None
static = instantiateVariableFont(font, {"wght": WEIGHT, "opsz": OPSZ})
buffer = io.BytesIO()
static.save(buffer)
upem = static["head"].unitsPerEm
cap = static["OS/2"].sCapHeight
glyphs = static.getGlyphSet()
order = static.getGlyphOrder()
scale = F / upem

shaper = hb.Font(hb.Face(hb.Blob(buffer.getvalue())))
shaped = hb.Buffer()
shaped.add_str("Futels")
shaped.guess_segment_properties()
hb.shape(shaper, shaped, {"kern": True, "liga": True})


def number(n: float) -> str:
    return f"{n:.2f}".rstrip("0").rstrip(".")


def wordmark(x0: float, baseline: float):
    """Outlined 'Futels' starting at x0 on the baseline: (path data, bounds)."""
    pen = SVGPathPen(glyphs, ntos=number)
    bounds = BoundsPen(glyphs)
    x = x0
    for info, pos in zip(shaped.glyph_infos, shaped.glyph_positions):
        name = order[info.codepoint]
        transform = (scale, 0, 0, -scale, x + pos.x_offset * scale, baseline - pos.y_offset * scale)
        glyphs[name].draw(TransformPen(pen, transform))
        glyphs[name].draw(TransformPen(bounds, transform))
        x += pos.x_advance * scale + TRACK * F
    return pen.getCommands(), bounds.bounds


def mark(x: float, y: float, height: float, colour: str | None = None) -> str:
    s = height / MARK_H
    return "".join(
        f'<rect x="{number(x + bx * s)}" y="{number(y + by * s)}" width="{number(bw * s)}" height="{number(bh * s)}" '
        f'rx="{number(MARK_R * s)}" fill="{colour or fill}"/>'
        for bx, by, bw, bh, fill in BLOCKS
    )


def write(folder: Path, name: str, w: float, h: float, body: str) -> None:
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {number(w)} {number(h)}" '
        f'width="{round(w)}" height="{round(h)}">\n<title>Futels</title>\n{body}\n</svg>\n'
    )
    (folder / name).write_text(svg, encoding="utf-8")
    print("svg", folder.name + "/" + name, f"{round(w)}x{round(h)}")


# ---------- horizontal: mark centred on the capital height, then the name
mark_h = MARK_EM * F
mark_w = MARK_W * mark_h / MARK_H
text_x = mark_w + GAP_EM * F
_, (_, ty0, tx1, ty1) = wordmark(text_x, 200)
cap_px = cap * scale
mark_top = 200 - cap_px / 2 - mark_h / 2
top, bottom = min(mark_top, ty0), max(mark_top + mark_h, ty1)
baseline = 200 - top
mark_top -= top
path, _ = wordmark(text_x, baseline)
W, H = tx1, bottom - top

horizontal = {
    "futels-logo.svg": (INK, None),                # light backgrounds
    "futels-logo-white.svg": (WHITE, None),        # dark backgrounds: colour mark, white name
    "futels-logo-black.svg": (INK, INK),           # one colour, black
    "futels-logo-mono-white.svg": (WHITE, WHITE),  # one colour, white
}
for name, (text_fill, mark_fill) in horizontal.items():
    write(SVG, name, W, H, mark(0, mark_top, mark_h, mark_fill) + f'<path d="{path}" fill="{text_fill}"/>')

# ---------- stacked: mark above the name, centred
stack_mark_h = 1.5 * F
stack_mark_w = MARK_W * stack_mark_h / MARK_H
gap = 0.32 * F
_, (sx0, sy0, sx1, _) = wordmark(0, 400)
SW = max(stack_mark_w, sx1 - sx0)
stack_baseline = stack_mark_h + gap + (400 - sy0)
stack_path, (_, _, _, sy1) = wordmark((SW - (sx1 - sx0)) / 2 - sx0, stack_baseline)
SH = sy1
stacked = {
    "futels-logo-stacked.svg": (INK, None),
    "futels-logo-stacked-white.svg": (WHITE, None),
    "futels-logo-stacked-mono-white.svg": (WHITE, WHITE),
}
for name, (text_fill, mark_fill) in stacked.items():
    write(SVG, name, SW, SH, mark((SW - stack_mark_w) / 2, 0, stack_mark_h, mark_fill) + f'<path d="{stack_path}" fill="{text_fill}"/>')

# ---------- name only
_, (wx0, wy0, wx1, wy1) = wordmark(0, 200)
word_path, _ = wordmark(-wx0, 200 - wy0)
for name, fill in {"futels-wordmark.svg": INK, "futels-wordmark-white.svg": WHITE}.items():
    write(SVG, name, wx1 - wx0, wy1 - wy0, f'<path d="{word_path}" fill="{fill}"/>')

# ---------- mark only
for name, colour in {"futels-mark.svg": None, "futels-mark-black.svg": INK, "futels-mark-white.svg": WHITE}.items():
    write(SVG, name, MARK_W, MARK_H, mark(0, 0, MARK_H, colour))

# ---------- app icon (rounded) and social avatar (square; the mark stays inside a circle crop)
icon_h = 43.08
write(SVG, "futels-app-icon.svg", 64, 64,
      '<rect width="64" height="64" rx="14" fill="#121212"/>' + mark((64 - MARK_W * icon_h / MARK_H) / 2, (64 - icon_h) / 2, icon_h))
avatar_h = 46
write(SVG, "futels-social-avatar.svg", 100, 100,
      '<rect width="100" height="100" fill="#121212"/>' + mark((100 - MARK_W * avatar_h / MARK_H) / 2, (100 - avatar_h) / 2, avatar_h))

# ---------- hero watermarks: transparent, for placing over dark photos and videos
write(WATERMARK, "futels-watermark-white-text.svg", W, H, mark(0, mark_top, mark_h) + f'<path d="{path}" fill="{WHITE}"/>')
write(WATERMARK, "futels-watermark-all-white.svg", W, H, mark(0, mark_top, mark_h, WHITE) + f'<path d="{path}" fill="{WHITE}"/>')
write(WATERMARK, "futels-watermark-mark-white.svg", MARK_W, MARK_H, mark(0, 0, MARK_H, WHITE))
print(f"done: units/em {upem}, cap height {cap}, lockup {W:.1f}x{H:.1f}")
