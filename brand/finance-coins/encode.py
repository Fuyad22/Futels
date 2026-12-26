"""Turns the pictures from coins.py into the WebP files the Futels Finance page shows.
Run: python brand/finance-coins/encode.py <folder with the PNGs>

Each sheet holds fifty coins on nothing, 10 by 5: the page uses every one twice, ten columns apart, which nobody sees and
which halves the download. A coin keeps its own small shadow: the same place in the empty tray is subtracted, so what is
left around the coin is only the shade it throws on the wood. The page lays the coins over the tray, and on phones over
the 10 by 10 one.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

src, out = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / "public/media/finance"
out.mkdir(parents=True, exist_ok=True)
CELL = np.array((88, 80))                 # one place at 100 %, as in coins.py
STAGE = (245, 166, 61)                    # the paper: --marigold in src/app/marketing-finance.css
total = 0


def save(im, name, quality, alpha=70):
    global total
    f = out / f"{name}.webp"
    im.save(f, "WEBP", quality=quality, method=6, alpha_quality=alpha)
    total += f.stat().st_size
    print(f"{name:14} {im.width}x{im.height} {f.stat().st_size / 1024:6.1f} KB")


def blur(a, r):
    return np.asarray(Image.fromarray(np.clip(a * 255, 0, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(r))) / 255


def sheet(name, empty):
    """The first fifty coins cut out of their picture, each with its shadow."""
    a = np.asarray(Image.open(src / f"{name}.png").convert("RGB")).astype(float)
    h, w = a.shape[:2]
    cw, ch = w / 20, h / 5
    x = ((np.arange(w) + 0.5) % cw / cw - 0.5)[None, :]
    y = ((np.arange(h) + 0.5) % ch / ch - 0.5)[:, None]
    r = np.hypot(x, y)                    # half a place is 0.5, a coin 0.441
    solid = np.clip((0.4625 - r) * cw / 1.6 + 0.5, 0, 1)
    shade = 1 - (a.sum(2) + 24) / (empty.sum(2) + 24)
    shade = np.clip((blur(np.clip(shade, 0, 1), 1.6) - 0.05) * 1.05, 0, 0.8) * np.clip((0.5 - np.maximum(abs(x), abs(y))) * cw / 5, 0, 1)
    alpha = solid + (1 - solid) * shade
    rgb = a * (solid / np.maximum(alpha, 1e-6))[..., None]        # the shadow is black, the coin its own colour
    return Image.fromarray(np.dstack([rgb, alpha * 255]).round().clip(0, 255).astype("uint8")).crop((0, 0, w // 2, h))


def soften(a, r):
    """The shadow on the paper with a wide soft edge, as on a cloudy day. The tray itself stays sharp: it never mixes into the blur."""
    wood = Image.fromarray(((a[..., 0] < 196) * 255).astype("uint8")).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(5))
    paper = np.asarray(wood) < 128
    h, w = paper.shape
    size = (h + round(4 * r), w + round(4 * r))
    fall = np.exp(-2 * (np.pi * r) ** 2 * (np.fft.fftfreq(size[0])[:, None] ** 2 + np.fft.rfftfreq(size[1])[None, :] ** 2))
    each = lambda c: np.fft.irfft2(np.fft.rfft2(c.astype(float), size) * fall, size)[:h, :w]      # a Gaussian blur, past 8 bits
    share = np.maximum(each(paper), 1e-4)
    soft = np.dstack([each(np.where(paper, a[..., c], 0)) / share for c in range(3)])
    return np.where(paper[..., None], soft, a)


def tray(name):
    """The empty tray. Towards the edges the paper turns into exactly the colour of the page's stage."""
    a = np.asarray(Image.open(src / f"{name}.png").convert("RGB")).astype(float)
    h, w = a.shape[:2]
    a = soften(a, 0.018 * h if w > 2 * h else 0.0125 * h)
    print(name, "paper", [a[p].round().astype(int).tolist() for p in ((9, 9), (9, w - 9), (h - 9, 9), (h - 9, w - 9), (h // 2, 9), (h // 2, w - 9))])
    ease = lambda t: (t := np.clip(t, 0, 1)) * t * (3 - 2 * t)
    x, y = np.arange(w), np.arange(h)
    k = (ease(np.minimum(x, w - 1 - x) / (h * 0.10))[None, :] * ease(np.minimum(y, h - 1 - y) / (h * 0.10))[:, None])[..., None]
    return Image.fromarray((a * k + np.array(STAGE) * (1 - k)).round().astype("uint8"))


wide, tall = tray("wide"), tray("tall")
full = np.asarray(Image.open(src / "wide.png").convert("RGB")).astype(float)
s = full.shape[1] / 2180                  # 1.5 when rendered at 150 %
left, top = round(210 * s), round(150 * s)
empty = full[top:top + round(400 * s), left:left + round(1760 * s)]
save(wide, "tray-wide", 72)
save(wide.resize((1635, 555), Image.LANCZOS), "tray-wide-s", 78)
save(tall.resize((1300, 1140), Image.LANCZOS), "tray-tall", 74)
for name in ("copper", "steel", "gold"):
    im = sheet(name, empty)
    save(im, name, 60)
    save(im.resize((10 * CELL[0], 5 * CELL[1]), Image.LANCZOS), f"{name}-s", 62)
print(f"{'together':14} {total / 1024:.1f} KB")
