"""Prints the shape of the word "Futels" in the logo, for WORD in src/components/logo.tsx.

Run from the repo root:  python brand/scripts/draw_wordmark.py      (needs: pip install fonttools brotli uharfbuzz)

It is the heading font at weight 680 and the logo's usual size (19 px), letters 0.03 em closer than normal. As a shape it is
there with the first paint and looks the same everywhere, also on pages that don't load the heading font.
Units: 1000 to the font size; the baseline is at 840, where text with line-height 1 has it.
"""
import io

import uharfbuzz as hb
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

font = instancer.instantiateVariableFont(TTFont("brand/source/GoogleSansFlex-headings.woff2"), {"wght": 680, "opsz": 19})
font.flavor = None
data = io.BytesIO()
font.save(data)
upem = font["head"].unitsPerEm
scale = 1000 / upem

buffer = hb.Buffer()
buffer.add_str("Futels")
buffer.guess_segment_properties()
hb.shape(hb.Font(hb.Face(data.getvalue())), buffer)

glyphs = font.getGlyphSet()
x, out = 0.0, []
for info, position in zip(buffer.glyph_infos, buffer.glyph_positions):
    pen = DecomposingRecordingPen(glyphs)
    glyphs[font.getGlyphName(info.codepoint)].draw(TransformPen(pen, (scale, 0, 0, -scale, x * scale, 840)))
    x += position.x_advance - 0.03 * upem
    here = (0, 0)
    for name, points in pen.value:
        spots = [tuple(round(v) for v in p) for p in points]
        if name == "moveTo":
            here = spots[0]
            out.append(f"M{here[0]} {here[1]}")
        elif name == "lineTo":
            if spots[0] != here:
                out.append(f"L{spots[0][0]} {spots[0][1]}")
                here = spots[0]
        elif name == "qCurveTo":
            for i, control in enumerate(spots[:-1]):  # TrueType leaves out the points halfway between two controls
                end = spots[-1] if i == len(spots) - 2 else tuple(round((a + b) / 2) for a, b in zip(control, spots[i + 1]))
                if end == here:
                    continue
                straight = abs((control[0] - here[0]) * (end[1] - here[1]) - (control[1] - here[1]) * (end[0] - here[0])) < 1
                out.append(f"L{end[0]} {end[1]}" if straight else f"Q{control[0]} {control[1]} {end[0]} {end[1]}")
                here = end
        elif name == "closePath":
            out.append("Z")
path = "".join(out)
print(f"width {x * scale:.0f}, {len(path)} characters")
print(path)
