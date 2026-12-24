"""Ballpoint handwriting made from Tiro Bangla (the brand's Bangla font): every letter is moved a little by hand,
reduced to its middle line and drawn again with a pen of even width. Used by ledger.py."""
import re
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
import uharfbuzz as hb
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

FONT = Path(__file__).resolve().parents[1] / "source" / "TiroBangla-bengali.woff2"
EM = 140  # pixels per em while drawing; words are made smaller afterwards

# Marks the Bangla font file does not have, as pen strokes: how wide they are, then lines of points (in ems).
MARKS = {
    ",": (0.17, [[(0.10, 0.05), (0.095, -0.03), (0.04, -0.12)]]),
    "-": (0.36, [[(0.05, 0.27), (0.30, 0.285)]]),
    "+": (0.42, [[(0.05, 0.27), (0.35, 0.275)], [(0.20, 0.42), (0.195, 0.12)]]),
    "/": (0.32, [[(0.27, 0.62), (0.04, -0.06)]]),
    "=": (0.42, [[(0.04, 0.34), (0.35, 0.35)], [(0.05, 0.20), (0.35, 0.215)]]),
    ".": (0.16, [[(0.07, 0.02), (0.085, 0.01)]]),
    ":": (0.18, [[(0.08, 0.40), (0.09, 0.39)], [(0.08, 0.08), (0.09, 0.07)]]),
}


@lru_cache(None)
def font():
    f = TTFont(FONT)
    f.flavor = None
    import io
    raw = io.BytesIO()
    f.save(raw)
    face = hb.Face(raw.getvalue())
    return f, f.getGlyphSet(), hb.Font(face), f["head"].unitsPerEm


@lru_cache(None)
def outline(name):
    """A glyph as closed lines of points, in font units."""
    _, glyphs, _, _ = font()
    pen = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(pen)
    loops, now = [], []
    t = np.linspace(0, 1, 9)[1:, None]
    for op, a in pen.value:
        a = [np.array(p, float) for p in a if p is not None]
        if op == "moveTo":
            now = [a[0]]
        elif op == "lineTo":
            now.append(a[0])
        elif op == "curveTo":
            p = now[-1]
            now.extend((1 - t) ** 3 * p + 3 * (1 - t) ** 2 * t * a[0] + 3 * (1 - t) * t * t * a[1] + t ** 3 * a[2])
        elif op == "qCurveTo":
            p, pts = now[-1], a
            for i, c in enumerate(pts[:-1]):
                e = pts[-1] if i == len(pts) - 2 else (c + pts[i + 1]) / 2
                now.extend((1 - t) ** 2 * p + 2 * (1 - t) * t * c + t * t * e)
                p = e
        elif op in ("closePath", "endPath") and len(now) > 2:
            loops.append(np.array(now))
    return loops


def shape(text):
    """The glyphs of a word with their places, as the font joins them, and the marks drawn as plain strokes."""
    f, _, hbf, upm = font()
    x, out, marks = 0.0, [], []
    for part in re.findall("[" + re.escape("".join(MARKS)) + "]|[^" + re.escape("".join(MARKS)) + "]+", text):
        if part in MARKS:
            marks += [(line, x) for line in MARKS[part][1]]
            x += MARKS[part][0]
            continue
        buf = hb.Buffer()
        buf.add_str(part)
        buf.guess_segment_properties()
        hb.shape(hbf, buf)
        starts = sorted({i.cluster for i in buf.glyph_infos}) + [len(part)]
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            name, letters = f.getGlyphName(info.codepoint), part[info.cluster:starts[starts.index(info.cluster) + 1]]
            looped = bool(set("মশ") & set(letters)) and not re.fullmatch("uni09(B[E-F]|C.|D7)", name)
            out.append((name, x + pos.x_offset / upm, pos.y_offset / upm, looped))
            x += pos.x_advance / upm
    return out, marks, x


def thin(mask):
    """Zhang-Suen thinning: what is left is the middle line, one pixel wide."""
    a = np.pad(mask.astype(np.uint8), 1)
    while True:
        gone = 0
        for step in (0, 1):
            p2, p3, p4, p5 = (np.roll(a, s, (0, 1)) for s in ((1, 0), (1, -1), (0, -1), (-1, -1)))
            p6, p7, p8, p9 = (np.roll(a, s, (0, 1)) for s in ((-1, 0), (-1, 1), (0, 1), (1, 1)))
            ring = (p2, p3, p4, p5, p6, p7, p8, p9, p2)
            count = sum(r.astype(np.uint8) for r in ring[:8])
            turns = sum(((ring[i] == 0) & (ring[i + 1] == 1)).astype(np.uint8) for i in range(8))
            if step == 0:
                rule = (p2 * p4 * p6 == 0) & (p4 * p6 * p8 == 0)
            else:
                rule = (p2 * p4 * p8 == 0) & (p2 * p6 * p8 == 0)
            drop = (a == 1) & (count >= 2) & (count <= 6) & (turns == 1) & rule
            gone += int(drop.sum())
            a[drop] = 0
        if not gone:
            return a[1:-1, 1:-1]


def prune(line, length):
    """Take away short side branches (the serifs), then let the real ends grow back."""
    k = np.ones((3, 3), np.float32)
    a, cut = line.copy(), []
    for _ in range(length):
        near = cv2.filter2D(a.astype(np.float32), -1, k, borderType=cv2.BORDER_CONSTANT) - a
        end = (a == 1) & (near <= 1)
        a[end] = 0
        cut.append(end)
    near = cv2.filter2D(a.astype(np.float32), -1, k, borderType=cv2.BORDER_CONSTANT) - a
    tip = ((a == 1) & (near <= 1)).astype(np.uint8)
    for _ in range(length):
        tip = (cv2.dilate(tip, np.ones((3, 3), np.uint8)) & line & (1 - a)).astype(np.uint8) | tip
    return a | tip


@lru_cache(None)
def loops(name):
    """Where ম and শ have a printed ball: a pen writes a small loop there. Centres and radius, in ems."""
    upm, k = font()[3], 300
    im = np.zeros((k * 2, k * 2), np.uint8)
    cv2.fillPoly(im, [np.round(np.column_stack([l[:, 0] / upm * k + k * 0.4, k * 1.3 - l[:, 1] / upm * k])).astype(np.int32) for l in outline(name)], 1)
    far = cv2.distanceTransform(im, cv2.DIST_L2, 5)
    n, part = cv2.connectedComponents((far > k * 0.068).astype(np.uint8))
    out = []
    for i in range(1, n):
        spot = np.where(part == i, far, 0)
        y, x = np.unravel_index(spot.argmax(), spot.shape)
        out.append(((x - k * 0.4) / k, (k * 1.3 - y) / k, spot.max() / k))
    return out


def cloud(shape_, wave, rng):
    """Smooth noise from about -1 to 1 whose hills are `wave` pixels apart."""
    h, w = shape_
    small = rng.normal(size=(max(3, int(h / wave) + 3), max(3, int(w / wave) + 3))).astype(np.float32)
    return cv2.resize(small, (w, h), interpolation=cv2.INTER_CUBIC)


def word(text, rng, width=0.034, slant=0.07, shake=1.0):
    """One word written by hand: how much ink there is per pixel (0 to 1), at EM pixels per em, and where its line starts."""
    glyphs, marks, advance = shape(text)
    pad = int(EM * 0.55)
    H, W = int(EM * 1.75), int(EM * advance) + 2 * pad
    base = int(EM * 1.12)
    big, balls = np.zeros((H, W), np.uint8), []
    for name, gx, gy, looped in glyphs:
        lines = outline(name)
        if not lines:
            continue
        upm = font()[3]
        every = np.vstack(lines) / upm
        mid = (every.min(0) + every.max(0)) / 2
        turn, size = np.radians(rng.normal(0, 1.7 * shake)), 1 + rng.normal(0, 0.030 * shake)
        c, s = np.cos(turn) * size, np.sin(turn) * size
        move = np.array([gx + rng.normal(0, 0.006 * shake), gy + rng.normal(0, 0.011 * shake)])
        turned = np.array([[c, s], [-s, c]])
        pts = [((l / upm - mid) @ turned + mid + move) * EM for l in lines]
        for bx, by, br in loops(name) if looped else []:
            q = ((np.array([bx, by]) - mid) @ turned + mid + move) * EM
            balls.append((q[0] + pad, base - q[1], br * EM))
        layer = np.zeros_like(big)
        cv2.fillPoly(layer, [np.round(np.column_stack([p[:, 0] + pad, base - p[:, 1]]) * 16).astype(np.int32) for p in pts], 1, shift=4)
        big |= layer
    # the hand is never quite steady
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    dx = cloud((H, W), EM * 0.62, rng) * EM * 0.017 * shake + cloud((H, W), EM * 0.20, rng) * EM * 0.006 * shake
    dy = cloud((H, W), EM * 0.62, rng) * EM * 0.017 * shake + cloud((H, W), EM * 1.7, rng) * EM * 0.022 * shake
    big = cv2.remap(big * 255, x + dx - (base - y) * slant, y + dy, cv2.INTER_LINEAR)
    solid = (big > 127).astype(np.uint8)
    # the dots under র, য় and ড় are too small for a middle line: the pen just presses there
    n, part, box, mid = cv2.connectedComponentsWithStats(solid, connectivity=8)
    dots = [i for i in range(1, n) if max(box[i, 2], box[i, 3]) < EM * 0.20]
    solid[np.isin(part, dots)] = 0
    line = prune(thin(solid), int(EM * 0.055))
    for bx, by, br in balls:
        qx, qy = bx, by
        for _ in range(4):  # where the unsteady hand moved this point to
            i, j = int(np.clip(qy, 0, H - 1)), int(np.clip(qx, 0, W - 1))
            qx, qy = bx - dx[i, j] + (base - qy) * slant, by - dy[i, j]
        a, b = br * rng.uniform(0.80, 0.95), br * rng.uniform(0.62, 0.80)
        t = np.linspace(0, 2 * np.pi, 40)
        tilt = rng.uniform(-0.5, 0.3)
        ring = np.round(np.column_stack([qx + a * np.cos(t) * np.cos(tilt) - b * np.sin(t) * np.sin(tilt), qy + a * np.cos(t) * np.sin(tilt) + b * np.sin(t) * np.cos(tilt)])).astype(np.int32)
        cv2.fillPoly(line, [ring], 0)
        cv2.polylines(line, [ring], True, 1, 1)
    for i in dots:
        a = mid[i] + rng.normal(0, EM * 0.006, 2)
        b = a + rng.normal(0, EM * 0.014, 2) + (EM * 0.012, EM * 0.006)
        cv2.line(line, tuple(int(round(v)) for v in a), tuple(int(round(v)) for v in b), 1, max(1, int(EM * 0.022)))
    for pts, gx in marks:
        p = np.array(pts) + rng.normal(0, 0.012 * shake, (len(pts), 2))
        p = np.column_stack([(p[:, 0] + gx + p[:, 1] * slant) * EM + pad, base - p[:, 1] * EM])
        cv2.polylines(line, [np.round(p).astype(np.int32)], False, 1, 1)
    far = cv2.distanceTransform((1 - line).astype(np.uint8), cv2.DIST_L2, 5)
    press = 1 + 0.16 * cloud((H, W), EM * 0.45, rng) + 0.06 * cloud((H, W), EM * 0.10, rng)
    r = EM * width * np.clip(press, 0.62, 1.4)
    ink = np.clip((r - far) / 2.2 + 0.5, 0, 1)
    ink *= np.clip(0.90 + 0.13 * cloud((H, W), EM * 0.08, rng) + 0.08 * cloud((H, W), EM * 0.5, rng), 0.55, 1)
    return ink, pad, base
