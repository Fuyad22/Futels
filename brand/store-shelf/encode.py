"""Turns the pictures from shelf.py into the WebP files the Futels Store page shows.
Run: python brand/store-shelf/encode.py <folder with the PNGs> [folder to write to]

board.webp is the board on white. Its left side fits its right side, so the page can repeat it. The product pictures are
the product and its shadow on nothing: the page lays them over the board. All have the same frame, 1.3 places wide.
<product>-turn.webp has the pictures of a product turning to the front, side by side (components/shelf-turn.tsx).
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, minimum_filter

src = Path(sys.argv[1])
out = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).resolve().parents[2] / "public/media/store"
out.mkdir(parents=True, exist_ok=True)
HIGH, STRIP = 370, 160                    # the frame and the part of it the board is in, in pixels at 100 %
EDGE = 336 / 370                          # where the board's front edge ends in the frame
WALL = 228 / 370                          # and where the board meets the wall
PRODUCTS = ("shield", "agriculture", "climate", "education", "ai", "security", "library", "order")
FRAMES = 8
total = 0


def save(im, name, quality, alpha=95):
    global total
    f = out / f"{name}.webp"
    im.save(f, "WEBP", quality=quality, method=6, alpha_quality=alpha)
    total += f.stat().st_size
    print(f"{name:18} {im.width}x{im.height} {f.stat().st_size / 1024:6.1f} KB")


def ease(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def product(path):
    """The product stays as it is. Its shadow on the wall and the board gets softer, and nothing of it is left where the picture ends."""
    a = np.asarray(Image.open(path).convert("RGBA")).astype(float) / 255
    h, w = a.shape[:2]
    x, y = (np.arange(w) + 0.5) / w, (np.arange(h) + 0.5) / h
    rgb, v = a[..., :3], a[..., 3]
    # the shadow alone, also behind the product: there it is as dark as at the nearest place where only shadow is seen
    only = minimum_filter(rgb.max(2) < 0.02, 3)
    away, near = distance_transform_edt(~only, return_indices=True)
    shadow = v[tuple(near)]
    part = np.where(only, 0, np.clip((v - shadow) / np.maximum(1 - shadow, 1e-3), 0, 1))        # how much of each pixel the product covers
    part[away > 6] = np.where(v[away > 6] > 0.99, 1, part[away > 6])
    # no grain in it, but it stays sharp where the product touches the board
    far = ease((distance_transform_edt(part < 0.5) - 3) / (h / 40))
    calm = shadow * (1 - far) + gaussian_filter(shadow, h / HIGH * 1.4) * far
    calm = np.clip(calm - 0.05 * (1 - calm) ** 2, 0, 1) ** 1.22
    calm *= ease(calm / 0.05)
    calm *= ease(np.minimum(x, 1 - x) / 0.10)[None, :] * (ease(y / 0.06) * (1 - 0.45 * ease((WALL - y) / 0.03 + 0.5)))[:, None]
    whole = part + (1 - part) * calm
    colour = np.clip(rgb * (v / np.maximum(whole, 1e-3))[..., None], 0, 1)
    colour[part <= 0] = 0
    return Image.fromarray((np.dstack([colour, whole]) * 255).round().astype("uint8"))


def board(path):
    a = np.asarray(Image.open(path).convert("RGBA")).astype(float) / 255
    h, w = a.shape[:2]
    y = (np.arange(h) + 0.5) / h
    rgb, v = a[..., :3], a[..., 3:]
    # the light falls a little differently at the two ends: even it out, so the pictures join
    solid = v[..., 0] > 0.99
    mean = np.array([rgb[solid[:, i], i].mean(0) for i in range(w)])
    k = np.fft.rfft(np.vstack([mean, mean[::-1]]), axis=0)
    k[6:] = 0
    rgb = rgb * (mean.mean(0) / np.fft.irfft(k, 2 * w, axis=0)[:w])[None]
    below = np.clip((y - EDGE) / (1 - EDGE), 0, 1)[:, None, None]
    v = np.where(below > 0, v * 0.36 * (1 - below) ** 2, v ** 1.1)
    flat = rgb * v + (1 - v)
    im = Image.fromarray((np.clip(flat, 0, 1) * 255).round().astype("uint8"))
    return im.crop((0, h - round(h * STRIP / HIGH), w, h))


if (src / "board.png").exists():
    b = board(src / "board.png")
    save(b if b.width == 2560 else b.resize((2560, round(b.height * 2560 / b.width)), Image.LANCZOS), "board", 84)
for p in PRODUCTS:
    f = src / f"{p}.png"
    if f.exists():
        im = product(f)
        for width in (832, 624, 416):
            if im.width >= width:
                save(im if im.width == width else im.resize((width, round(im.height * width / im.width)), Image.LANCZOS), f"{p}-{width}", 80)
    turn = [src / f"{p}@{k + 1}.png" for k in range(FRAMES)]
    if all(f.exists() for f in turn):
        pictures = [product(f) for f in turn]
        w, h = pictures[0].size
        strip = Image.new("RGBA", (w * FRAMES, h))
        for k, im in enumerate(pictures):
            strip.paste(im, (k * w, 0))
        save(strip, f"{p}-turn", 74, 85)
print(f"{'together':18} {total / 1024:.1f} KB")
