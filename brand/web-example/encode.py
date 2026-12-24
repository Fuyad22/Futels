"""Turns the pictures from products.py into the WebP files the Futels Web page shows.
Run: python brand/web-example/encode.py <folder with the PNGs>
"""
import sys
from pathlib import Path

from PIL import Image, ImageEnhance

src, out = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / "public/media/web"
out.mkdir(parents=True, exist_ok=True)
# a light grade per picture set, as a photographer would: (gamma below 1 = brighter mid-tones, colour strength, contrast)
GRADE = {"shop": (1.04, 1.14, 1.08), "cafe": (0.93, 1.06, 1.0), "school": (0.96, 1.12, 1.06)}
total = 0
for name in ("shop", "cafe", "school", "shop-cup", "shop-bowl", "shop-jug", "cafe-milk", "cafe-lemon", "cafe-biscuit"):
    im = Image.open(src / f"{name}.png").convert("RGB")
    gamma, colour, contrast = GRADE[name.split("-")[0]]
    curve = [min(255, max(0, round(124 + (255 * (v / 255) ** gamma - 128) * contrast) if contrast != 1 else round(255 * (v / 255) ** gamma))) for v in range(256)]
    im = ImageEnhance.Color(im.point(curve * 3)).enhance(colour)
    im.thumbnail((720, 900) if "-" not in name else (400, 350), Image.LANCZOS)
    f = out / f"{name}.webp"
    im.save(f, "WEBP", quality=84, method=6)
    total += f.stat().st_size
    print(f"{name:13} {im.width}x{im.height} {f.stat().st_size / 1024:6.1f} KB")
print(f"{'together':13} {total / 1024:.1f} KB")
