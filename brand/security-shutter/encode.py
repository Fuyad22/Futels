"""Turns the pictures from shutter.py into the WebP files the Futels Security page shows.
Run: python brand/security-shutter/encode.py <folder with the PNGs>
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

src, out = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / "public/media/security"
out.mkdir(parents=True, exist_ok=True)
total = 0


def save(im, name, quality, alpha=88):
    global total
    f = out / f"{name}.webp"
    im.save(f, "WEBP", quality=quality, method=6, alpha_quality=alpha)
    total += f.stat().st_size
    print(f"{name:16} {im.width}x{im.height} {f.stat().st_size / 1024:6.1f} KB")


def soften(im):
    """Only the shadow, never the lock: take the grain out of it (that makes the file a third smaller), and fade it out
    towards the edges, because it runs on past the picture, where it would end in a line."""
    a = np.asarray(im.convert("RGBA")).astype(float)
    h, w = a.shape[:2]
    solid = ((a[..., :3].max(2) > 14) | (a[..., 3] > 250)) & (a[..., 3] > 40)
    solid = np.asarray(Image.fromarray((solid * 255).astype("uint8")).filter(ImageFilter.MaxFilter(3))) / 255
    lock = np.asarray(Image.fromarray((solid * 255).astype("uint8")).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1))) / 255
    smooth = np.asarray(Image.fromarray(a[..., 3].round().astype("uint8")).filter(ImageFilter.GaussianBlur(2.5)))
    a[..., 3] = a[..., 3] * lock + smooth * (1 - lock)
    ease = lambda d, k: (t := np.clip(d / k, 0, 1)) * t * (3 - 2 * t)
    x, y = np.arange(w), np.arange(h)
    fade = ease(np.minimum(x, w - 1 - x), w * 0.13)[None, :] * (ease(y, h * 0.04) * ease(h - 1 - y, h * 0.16))[:, None]
    a[..., 3] *= np.maximum(solid, fade)
    return Image.fromarray(a.round().astype("uint8"))


for shape, size in (("wide", (2400, 1400)), ("tall", (900, 2100))):
    save(Image.open(src / f"{shape}.png").convert("RGB").resize(size, Image.LANCZOS), f"shutter-{shape}", 74)
for name in ("plate", "plate-wide"):
    save(Image.open(src / f"{name}.png").convert("RGBA"), name, 88)
for name in ["hasp", "ring"] + [f"lock-{n}-{state}" for n in range(1, 6) for state in ("shut", "loose", "open")]:
    im = soften(Image.open(src / f"{name}.png"))
    save(im, name, 78, 76)
    save(im.resize((200, 300), Image.LANCZOS), f"{name}-s", 82, 78)
for letter in "abcdf":  # the grade: the sign that hangs over the shutter, and the plate in the report
    im = soften(Image.open(src / f"grade-{letter}.png"))
    save(im, f"grade-{letter}", 80, 78)
    save(im.resize((360, 500), Image.LANCZOS), f"grade-{letter}-s", 84, 80)
    r, g, b, a = Image.open(src / f"rung-{letter}.png").convert("RGBA").split()
    r, g, b = (c.point(lambda v: min(255, round(v * 1.12))) for c in (r, g, b))  # on a white page its white has to be white too
    save(Image.merge("RGBA", (r, g, b, a)), f"rung-{letter}", 86)
print(f"{'together':16} {total / 1024:.1f} KB")
