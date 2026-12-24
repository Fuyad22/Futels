"""Everything written on the desk of the Futels Developer page: the pages of the three ledgers, the cash memos, the
calculator's keys and display. Bangla is always Tiro Bangla (print), or a ballpoint version of it (pen.py).
  python brand/developer-desk/ledger.py props <work folder>    before rendering: slip1-3.png, keys.png, lcd.png
  python brand/developer-desk/ledger.py write <work folder>    after rendering: writes the pages, makes public/media/developer/*.webp
                                                               (add a folder and e.g. sales-wide,wide-tablet to make only those)
The rows come from src/lib/ledger-rows.json, the same file the software on the tablet reads.
"""
import io
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

import pen

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
BLUE, RED, BLACK = (34, 52, 134), (176, 34, 38), (38, 38, 46)
RULE, RULE2, COLUMN = (150, 178, 205), (196, 211, 223), (214, 128, 122)


def printed(text, size, spread=0.0):
    """Printed Tiro Bangla: ink per pixel, with where its line starts."""
    glyphs, marks, advance = pen.shape(text)
    k, upm = 4, pen.font()[3]
    pad, base = int(size * 0.3), int(size * 1.15)
    im = np.zeros((int(size * 1.7) * k, (int(size * advance) + 2 * pad) * k), np.uint8)
    for name, gx, gy, _ in glyphs:
        loops = pen.outline(name)
        if loops:
            layer = np.zeros_like(im)
            cv2.fillPoly(layer, [np.round(np.column_stack([(l[:, 0] / upm + gx) * size + pad, base - (l[:, 1] / upm + gy) * size]) * k * 16).astype(np.int32) for l in loops], 255, cv2.LINE_AA, 4)
            im = np.maximum(im, layer)
    for pts, gx in marks:
        p = np.column_stack([(np.array(pts)[:, 0] + gx) * size + pad, base - np.array(pts)[:, 1] * size]) * k
        cv2.polylines(im, [np.round(p).astype(np.int32)], False, 255, max(1, int(size * 0.07 * k)), cv2.LINE_AA)
    return cv2.resize(im.astype(np.float32) / 255, None, fx=1 / k, fy=1 / k, interpolation=cv2.INTER_AREA), pad, base


class Sheet:
    """A page to write on: how much of the paper's light each pixel still lets back, per colour (1 = clean paper)."""

    def __init__(self, w, h, seed):
        self.px = np.ones((h, w, 3), np.float32)
        self.rng = np.random.default_rng(seed)

    def put(self, ink, x, y, colour, strong=1.0):
        h, w = ink.shape
        x, y = int(round(x)), int(round(y))
        x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, self.px.shape[1]), min(y + h, self.px.shape[0])
        if x1 <= x0 or y1 <= y0:
            return
        m = ink[y0 - y:y1 - y, x0 - x:x1 - x, None] * strong
        self.px[y0:y1, x0:x1] *= 1 - m * (1 - np.array(colour, np.float32) / 255)

    def hand(self, text, x, y, size, colour=BLUE, align="left", width=0.033, shake=1.0, strong=0.96, gap=0.30, fit=None):
        """Words written by hand on the line y; `x` is the left, right or middle."""
        words = [pen.word(t, self.rng, width, shake=shake) for t in text.split(" ")]
        k = size / pen.EM
        wide = [(i.shape[1] - 2 * p) * k for i, p, _ in words]
        total = sum(wide) + gap * size * (len(words) - 1)
        if fit and total > fit:  # long names are written a little smaller and closer, as people do
            gap = max(0.17, gap * fit / total)
            shrink = min(1.0, (fit - gap * size * (len(words) - 1)) / sum(wide))
            size, k, wide = size * shrink, k * shrink, [w * shrink for w in wide]
            total = sum(wide) + gap * size * (len(words) - 1)
        x -= total if align == "right" else total / 2 if align == "center" else 0
        start, drift = x, self.rng.normal(0, 0.006)
        for (ink, pad, base), w in zip(words, wide):
            small = cv2.resize(ink, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
            self.put(small, x - pad * k, y - base * k + (x - start) * drift + self.rng.normal(0, size * 0.022), colour, strong)
            x += w + gap * size * (1 + self.rng.normal(0, 0.12))
        return start, start + total

    def type(self, text, x, y, size, colour=BLACK, align="left", strong=0.9):
        ink, pad, base = printed(text, size)
        w = ink.shape[1] - 2 * pad
        x -= w if align == "right" else w / 2 if align == "center" else 0
        self.put(ink, x - pad, y - base, colour, strong)

    def stroke(self, pts, colour=BLUE, width=3.0, wobble=1.5, strong=0.92):
        """A free pen line through points."""
        p = np.array(pts, float)
        t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        s = np.linspace(0, t[-1], max(8, int(t[-1] / 14)))
        q = np.column_stack([np.interp(s, t, p[:, 0]), np.interp(s, t, p[:, 1])])
        q += cv2.GaussianBlur(self.rng.normal(0, wobble * 2.2, q.shape).astype(np.float32), (1, 5), 0)
        x0, y0 = np.floor(q.min(0) - width * 2 - 2).astype(int)
        x1, y1 = np.ceil(q.max(0) + width * 2 + 2).astype(int)
        im = np.zeros(((y1 - y0) * 4, (x1 - x0) * 4), np.uint8)
        cv2.polylines(im, [np.round((q - (x0, y0)) * 4).astype(np.int32)], False, 255, max(1, int(width * 4)), cv2.LINE_AA)
        self.put(cv2.resize(im.astype(np.float32) / 255, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA), x0, y0, colour, strong)

    def rule(self, x0, y0, x1, y1, colour, width=1.0, strong=0.9):
        """A printed line, straight along x or y."""
        im = np.zeros((int(abs(y1 - y0)) + 5, int(abs(x1 - x0)) + 5), np.float32)
        if y0 == y1:
            lo = 2.5 - width / 2 + (y0 % 1)
            for r in range(im.shape[0]):
                im[r, 2:-2] = np.clip(min(r + 1, lo + width) - max(r, lo), 0, 1)
        else:
            lo = 2.5 - width / 2 + (x0 % 1)
            for c in range(im.shape[1]):
                im[2:-2, c] = np.clip(min(c + 1, lo + width) - max(c, lo), 0, 1)
        self.put(im, int(min(x0, x1)) - 2, int(min(y0, y1)) - 2, colour, strong)

    def save(self, path):
        Image.fromarray((np.clip(self.px, 0, 1) * 255 + 0.5).astype(np.uint8)).save(path)


def latin(size, weight=500):
    f = TTFont(ROOT / "brand/source/GoogleSansFlex-variable.woff2")
    f.flavor = None
    raw = io.BytesIO()
    f.save(raw)
    raw.seek(0)
    font = ImageFont.truetype(raw, size)
    names = [a["name"] for a in font.get_variation_axes()]
    font.set_variation_by_axes([weight if b"eight" in n else {b"Optical Size": 24}.get(n, a["default"]) for n, a in zip(names, font.get_variation_axes())])
    return font


def keys(path):
    """White on black: the labels of the 25 keys."""
    im = Image.new("L", (1000, 880), 0)
    d = ImageDraw.Draw(im)
    big, small = latin(92, 560), latin(60, 560)
    rows = (("AC", "C", "%", "GT", "MU"), ("7", "8", "9", "÷", "M+"), ("4", "5", "6", "×", "M−"), ("1", "2", "3", "−", "MR"), ("0", "00", ".", "+", "="))
    for r, row in enumerate(rows):
        for c, t in enumerate(row):
            d.text((100 + c * 200, 88 + r * 176), t, 255, big if len(t) == 1 and t != "%" else small, "mm")
    im.save(path)


def lcd(path, number="128700"):
    """The calculator's seven-part digits."""
    im = np.zeros((210, 800), np.uint8)
    parts = {"a": [(12, 0), (68, 0), (58, 12), (22, 12)], "b": [(74, 6), (74, 66), (62, 58), (62, 18)], "c": [(74, 78), (74, 138), (62, 126), (62, 86)],
             "d": [(12, 144), (68, 144), (58, 132), (22, 132)], "e": [(6, 78), (6, 138), (18, 126), (18, 86)], "f": [(6, 6), (6, 66), (18, 58), (18, 18)],
             "g": [(14, 72), (22, 66), (58, 66), (66, 72), (58, 78), (22, 78)]}
    on = {"0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg"}
    x = 800 - 40 - 92
    cv2.circle(im, (800 - 26, 178), 7, 255, -1, cv2.LINE_AA)
    for ch in reversed(number):
        for s, p in parts.items():
            q = np.array([[(a + x - (b - 144) * 0.08) * 16, (b + 34) * 16] for a, b in p]).astype(np.int32)
            cv2.fillPoly(im, [q], 235 if s in on[ch] else 16, cv2.LINE_AA, 4)
        x -= 98
    Image.fromarray(im).save(path)


def slip(path, number, name, goods, much, price, paid, seed):
    """A cash memo: printed form, filled in by hand. The same sale is then written again in the ledger."""
    s = Sheet(1000, 1420, seed)
    s.type("ক্যাশ মেমো", 500, 150, 92, RED, "center")
    s.type("নং", 70, 250, 44, RED)
    s.hand(number, 130, 252, 78, RED)
    s.type("তারিখ", 610, 250, 44, RED)
    s.hand("১০/১২", 720, 250, 78)
    s.type("নাম", 70, 340, 44, RED)
    s.hand(name, 180, 338, 88, fit=740)
    for x0, x1, y in ((140, 560, 262), (715, 930, 262), (160, 930, 352)):
        s.rule(x0, y, x1, y, RED, 2.2, 0.6)
    top, foot = 410, 990
    for y in (top, top + 76, foot, foot + 100, foot + 200, foot + 300):
        s.rule(60, y, 940, y, RED, 3.2, 0.8)
    s.rule(60, top, 60, foot + 300, RED, 3.2, 0.8)
    s.rule(430, top, 430, foot, RED, 3.2, 0.8)
    for x in (610, 940):
        s.rule(x, top, x, foot + 300, RED, 3.2, 0.8)
    for text, x in (("মালের নাম", 245), ("পরিমাণ", 520), ("টাকা", 775)):
        s.type(text, x, top + 54, 44, RED, "center")
    y = top + 178
    s.hand(goods, 84, y, 84, fit=330)
    s.hand(much, 520, y, 80, align="center", fit=164)
    s.hand(bn(price), 918, y, 84, align="right")
    for i in range(4):
        s.rule(60, top + 204 + i * 100, 940, top + 204 + i * 100, RED, 1.6, 0.35)
    s.stroke([(500, 640), (560, 760), (530, 860), (600, 960)], BLUE, 5, 3)
    for i, (label, v) in enumerate((("মোট", price), ("জমা", paid), ("বাকি", price - paid))):
        s.type(label, 590, foot + 66 + i * 100, 48, RED, "right")
        s.hand(bn(v) if v else "—".replace("—", "-"), 918, foot + 72 + i * 100, 84, align="right")
    s.stroke([(110, 1330), (160, 1262), (182, 1336), (215, 1272), (240, 1330), (290, 1286), (320, 1322), (420, 1290)], BLUE, 5, 3)
    s.save(path)


def props(out):
    keys(out / "keys.png")
    lcd(out / "lcd.png")
    slip(out / "slip1.png", "২৩৮", "রহিম স্টোর", "মিনিকেট", "১০ বস্তা", 38000, 26000, 3)
    slip(out / "slip2.png", "২৩৯", "মায়ের দোয়া স্টোর", "সয়াবিন", "৬ কার্টন", 22200, 10000, 4)
    slip(out / "slip3.png", "২৪০", "শাপলা হোটেল", "আটাশ চাল", "৫ বস্তা", 15500, 5500, 5)
    print("made keys.png, lcd.png, slip1-3.png")


# ---------------------------------------------------------------- the ledgers' pages
DATA = json.loads((ROOT / "src/lib/ledger-rows.json").read_text(encoding="utf-8"))
SHAPES = {"wide": (3.10, 2.12), "tall": (1.55, 2.12)}  # the page in desk.py, in units of 10 cm
HEADS = {"no": "নং", "name": "নাম", "goods": "মাল", "price": "দাম", "paid": "জমা", "due": "বাকি", "before": "আগে ছিল", "came": "এলো", "went": "গেলো",
         "left": "আছে", "rate": "রোজ", "days": "দিন", "pay": "পাওনা", "d0": "শ", "d1": "র", "d2": "সো", "d3": "ম", "d4": "বু", "d5": "বৃ"}
TITLES = {"sales": "বিক্রি আর বাকি", "stock": "মালের স্টক", "staff": "হাজিরা আর বেতন"}


def bn(n, group=True):
    """1234567 -> ১২,৩৪,৫৬৭"""
    t = str(n)
    if group and len(t) > 3:
        head, tail = t[:-3], t[-3:]
        parts = []
        while head:
            parts.insert(0, head[-2:])
            head = head[:-2]
        t = ",".join(parts + [tail])
    return t.translate(str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯"))


def cells(ledger, row):
    if ledger == "sales":
        return {"name": row["name"][0], "goods": row["goods"][0], "price": row["price"], "paid": row["paid"], "due": row["price"] - row["paid"]}
    if ledger == "stock":
        return {"name": row["name"][0], "before": row["before"], "came": row["came"], "went": row["went"], "left": row["before"] + row["came"] - row["went"]}
    days = row["days"]
    return {"name": row["name"][0], "rate": row["rate"], "days": days.count("1"), "pay": days.count("1") * row["rate"], **{f"d{i}": d for i, d in enumerate(days)}}


def write_page(ledger, shape, scale):
    """One ledger on clean paper, `scale` pixels per 10 cm."""
    pw, ph = SHAPES[shape]
    W, H = round(pw * scale), round(ph * scale)
    s = Sheet(W, H, {"sales": 21, "stock": 5, "staff": 9}[ledger] + (100 if shape == "tall" else 0))
    d, lines, rng = DATA[ledger], DATA["lines"], s.rng
    step, first, (h0, h1), (f0, f1) = lines["step"], lines["first"], lines["head"], lines["foot"]
    cols = {c[0]: c[1:] for c in d[shape]}
    em = step * H * (0.52 if shape == "wide" else 0.56)
    base = lambda top: (top + step * 0.70) * H  # where the writing sits in a row
    thin_, pen_ = scale * 0.0030, em * 0.055
    # printed lines, twice as many as the rows: people skip a line
    y = h0
    while y < 0.992:
        s.rule(0, y * H, W, y * H, RULE, thin_, 0.62)
        y += step / 2
    # columns and headings drawn with a ruler and a red pen
    edges = [c[1] for c in d[shape]]
    ends = [c[2] for c in d[shape]]
    for left, right in zip(ends[:-1], edges[1:]):
        x = (left + right) / 2
        if shape == "wide" and left < 0.5 < right:
            continue
        lean = rng.normal(0, 0.0009)
        s.stroke([((x - lean) * W, (h0 - 0.004 + rng.normal(0, 0.003)) * H), ((x + lean) * W, (f1 + 0.004 + rng.normal(0, 0.003)) * H)], RED, pen_ * 0.72, 0.25, 0.72)
    halves = [(0.012, 0.486), (0.514, 0.986)] if shape == "wide" else [(0.03, 0.97)]
    for a, b in halves:
        for yy in (h0, h1, f0, f1, f1 + 0.008):
            t = rng.normal(0, 0.0006, 2)
            s.stroke([(a * W, (yy + t[0]) * H), (b * W, (yy + t[1]) * H)], RED, pen_ * 0.72, 0.25, 0.72)

    def put(key, text, top, colour=BLUE, size=1.0, dy=0.0, **more):
        a, b, side = cols[key]
        x = {"left": a, "right": b, "center": (a + b) / 2}[side] * W
        return s.hand(text, x, base(top) + dy * H, em * size, colour, side, fit=(b - a) * W, **more)

    if ledger == "sales" and shape == "wide":  # where the tea glass stood
        cx, cy, r = 0.385 * W, 0.955 * H, 0.255 * scale
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        far = np.hypot(x - cx, y - cy) + pen.cloud((H, W), scale * 0.10, rng) * scale * 0.004
        turn = np.arctan2(y - cy, x - cx)
        wet = np.clip(0.55 + 0.45 * np.sin(turn * 1.0 + 0.7) + 0.25 * np.sin(turn * 3.1), 0.06, 1)
        ring = np.exp(-(((far - r) / (scale * 0.0085)) ** 2)) * 0.55 + np.exp(-(((far - r * 0.965) / (scale * 0.030)) ** 2)) * 0.16
        s.px *= 1 - (ring * wet)[..., None] * (1 - np.array([0.72, 0.52, 0.31], np.float32))
    # the heading
    title = lines["title"] * H
    x0, x1 = s.hand(TITLES[ledger], cols["name"][0] * W, title, em * 1.28, BLUE, width=0.036)
    s.stroke([(x0 - em * 0.1, title + em * 0.42), ((x0 + x1) / 2, title + em * 0.36), (x1 + em * 0.2, title + em * 0.40)], BLUE, pen_, 0.8, 0.85)
    last = d[shape][-1][2]
    s.hand("১০/১২" if ledger != "staff" else "৫-১০/১২", last * W, title, em, BLUE, "right")
    if shape == "wide":
        s.hand("তারিখ", (last - (0.115 if ledger != "staff" else 0.145)) * W, title, em * 0.92, BLUE, "right")
    for key in cols:
        put(key, HEADS[key], h0 - 0.002, RED, 0.80 if not key.startswith("d") or key in ("due", "days") else 0.74)
    # the rows
    total = {}
    for i, row in enumerate(d["rows"]):
        top, c = first + i * step, cells(ledger, row)
        for key in cols:
            if key == "no":
                put(key, bn(i + 1), top, size=0.86)
                continue
            v = c[key]
            if isinstance(v, int):
                total[key] = total.get(key, 0) + v
            if key in ("due", "came") and v == 0:
                if key == "due":
                    put(key, "শোধ", top, RED, 0.92)
                else:
                    a, b, _ = cols[key]
                    s.stroke([((b - 0.045) * W, base(top) - em * 0.24), ((b - 0.010) * W, base(top) - em * 0.27)], BLUE, pen_, 0.6)
                continue
            if key.startswith("d") and len(key) == 2:
                a, b, _ = cols[key]
                mx, my = (a + b) / 2 * W + rng.normal(0, em * 0.05), base(top) - em * 0.22 + rng.normal(0, em * 0.04)
                if v == "1":
                    s.stroke([(mx - em * 0.20, my), (mx - em * 0.06, my + em * 0.20), (mx + em * 0.26, my - em * (0.30 + rng.random() * 0.08))], BLUE, pen_ * 1.05, 0.5)
                else:
                    s.hand("অ", mx, base(top), em * 0.86, RED, "center")
                continue
            put(key, bn(v) if isinstance(v, int) else v, top)
    # the total, added up wrong the first time
    name_x = cols["name"][0] * W
    if ledger == "stock":
        s.hand("তেল আর লবণ আনতে হবে" if shape == "wide" else "তেল, লবণ আনতে হবে", name_x, base(f0), em * 1.02, RED)
        a, b, _ = cols["left"]
        for i in (3, 5):  # circles the two that are running out
            cx, cy = (b - (0.012 if shape == "wide" else 0.022)) * W, base(first + i * step) - em * 0.24
            t = np.linspace(-0.4, 2 * np.pi + 0.25, 40)
            s.stroke(np.column_stack([cx + em * 0.52 * np.cos(t) * (1 + 0.02 * t), cy + em * 0.44 * np.sin(t)]), RED, pen_, 0.9, 0.85)
    else:
        s.hand("মোট", name_x, base(f0), em * 1.06, BLUE, width=0.040)
        right = "pay" if ledger == "staff" else "due"
        for key in ("price", "paid", right):
            if key in cols and key in total:
                put(key, bn(total[key]), f0, width=0.040)
        wrong = {"sales": total.get("due", 0) - 1000, "staff": total.get("pay", 0) - 600}[ledger]
        a, b, _ = cols[right]
        low = base(f0) + step * 0.80 * H
        w0, w1 = s.hand(bn(wrong), b * W, low, em * 0.86, BLUE, "right")
        for k in range(3):
            s.stroke([(w0 - em * 0.12, low - em * (0.10 + 0.13 * k)), ((w0 + w1) / 2, low - em * (0.20 + 0.10 * k)), (w1 + em * 0.12, low - em * (0.14 + 0.15 * k))], BLUE, pen_, 1.6, 0.9)
    return s.px


def lay(px, page, over=2):
    """The written page as the camera sees it: how much light the ink lets back, per pixel of the picture."""
    h, w = page.shape[:2]
    big = cv2.resize(page, (w * over, h * over), interpolation=cv2.INTER_LINEAR)
    m = np.maximum(big[..., 2], 1e-4)
    u, v = big[..., 0] / m, big[..., 1] / m
    on = (big[..., 2] > 0.5) & (u >= 0) & (u <= 1) & (v >= 0) & (v <= 1)
    out = cv2.remap(px, (u * px.shape[1] - 0.5).astype(np.float32), (v * px.shape[0] - 0.5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    out[~on] = 1.0
    return cv2.resize(out, (w, h), interpolation=cv2.INTER_AREA), on


def save(im, dest, name, box=None):
    """One picture in two sizes. `box` cuts out a part; its corners fall on whole pixels in both sizes."""
    kb = []
    for k in (1, 2 / 3):
        w, h = round(im.width * k), round(im.height * k)
        small = im if k == 1 else im.resize((w, h), Image.LANCZOS)
        part = small.crop([round(v * k) for v in box]) if box else small
        file = dest / f"{name}-{w}.webp"
        part.save(file, quality=80, method=6)
        kb.append(f"{w}: {file.stat().st_size // 1024} KB")
    return f"{name}  " + ", ".join(kb)


def one(job):
    """Writes one ledger on the rendered blank page. Sales is saved with the whole desk around it, the others as the page alone."""
    folder, ledger, shape, dest = job
    folder, dest = Path(folder), Path(dest)
    base = np.asarray(Image.open(folder / f"{shape}-ledger.png").convert("RGB"), np.float32) / 255
    page = np.load(folder / f"{shape}-ledger-page.npy")
    per_unit = base.shape[1] / {"wide": 6.20, "tall": 1.98}[shape]
    light, _ = lay(write_page(ledger, shape, per_unit * 2), page)
    done = Image.fromarray((np.clip(base * light, 0, 1) * 255 + 0.5).astype(np.uint8))
    done.save(folder / f"seen-{ledger}-{shape}.png")
    if ledger == "sales":
        return save(done, dest, f"{shape}-{ledger}")
    # the page's box in the picture, the same for every ledger, in steps of 3 pixels (2 in the smaller size)
    seen = page[..., 0] / np.maximum(page[..., 2], 1e-4)
    ys, xs = np.where((page[..., 2] > 0.5) & (seen >= 0))
    box = [int(xs.min()) // 3 * 3, int(ys.min()) // 3 * 3, (int(xs.max()) + 3) // 3 * 3, (int(ys.max()) + 3) // 3 * 3]
    css = "left: {:.4g}%; top: {:.4g}%; width: {:.4g}%; height: {:.4g}%".format(*(100 * v / n for v, n in zip((box[0], box[1], box[2] - box[0], box[3] - box[1]), (done.width, done.height) * 2)))
    return save(done, dest, f"{shape}-{ledger}", box) + "  " + css


def tablet(path, shape):
    """The tablet without the pin-prick reflections along the edge of its glass, which look like faults at normal size:
    the outer 14 pixels of the glass get the colour of the glass next to them. The outline is the one in desk.py."""
    im = np.asarray(Image.open(path).convert("RGB"), np.float32)
    height, width = im.shape[:2]
    field, w, h = {"wide": (6.20, 3.27, 2.29), "tall": (1.98, 1.68, 2.27)}[shape]
    lens = field * 110 / 36
    px = width / field * lens / (lens - 0.0612)  # pixels in 10 cm, at the height of the glass

    def glass(inset):
        r, x, y = 0.152 * px - inset, w / 2 * px - inset, h / 2 * px - inset
        turn = np.radians(np.arange(0, 360, 3)) + 1e-9
        ring = np.column_stack([width / 2 + np.sign(np.cos(turn)) * (x - r) + r * np.cos(turn), height / 2 + np.sign(np.sin(turn)) * (y - r) + r * np.sin(turn)])
        mask = np.zeros((height, width), np.uint8)
        cv2.fillPoly(mask, [np.round((ring - 0.5) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
        return (mask / 255).astype(np.float32)[..., None]

    inner = glass(14)
    near = cv2.GaussianBlur(im * inner, (0, 0), 9) / np.maximum(cv2.GaussianBlur(inner, (0, 0), 9), 1e-4)[..., None]
    edge = glass(0.4) * (1 - cv2.GaussianBlur(glass(18), (0, 0), 2)[..., None])
    return Image.fromarray(np.clip(im * (1 - edge) + near * edge + 0.5, 0, 255).astype(np.uint8))


def write(folder, dest, only=None):
    dest.mkdir(parents=True, exist_ok=True)
    jobs = [(str(folder), l, s, str(dest)) for s in SHAPES if (folder / f"{s}-ledger-page.npy").exists() for l in TITLES if not only or f"{l}-{s}" in only]
    with ProcessPoolExecutor(3) as pool:
        for line in pool.map(one, jobs):
            print(line, flush=True)
    for name in ("wide-tablet", "tall-tablet"):
        if (folder / f"{name}.png").exists() and (not only or name in only):
            print(save(tablet(folder / f"{name}.png", name[:4]), dest, name), flush=True)


if __name__ == "__main__":
    job, folder = sys.argv[1], Path(sys.argv[2])
    if job == "props":
        props(folder)
    else:
        dest = Path(sys.argv[3]) if len(sys.argv) > 3 else ROOT / "public/media/developer"
        write(folder, dest, sys.argv[4].split(",") if len(sys.argv) > 4 else None)
