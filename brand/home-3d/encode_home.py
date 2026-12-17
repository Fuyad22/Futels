# PNG frames from Blender -> WebP frames for the site.
# usage: python encode.py <png_dir> <site_public_media_dir>
#   desktop: all frames, 1920x1200         -> <out>/d/0001.webp ...  (renders are 2160x1350)
#   phone:   105 frames, centre crop -> 936x1080 -> <out>/p/0001.webp ...
# The background is levelled to a neutral grey so the frames match the page band exactly.
import os, sys
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
TOTAL, PHONE_N = 210, 105
TARGET = (245, 245, 245)
PHONE_BOX = tuple(map(int, os.environ.get("PHONE_BOX", "840,0,2010,1350").split(",")))   # in render pixels
DESK, PHONE = (1920, 1200), (936, 1080)
os.makedirs(os.path.join(out, "d"), exist_ok=True)
os.makedirs(os.path.join(out, "p"), exist_ok=True)

def frame(i):
    p = os.path.join(src, f"{i:04d}.png")
    return Image.open(p).convert("RGB") if os.path.exists(p) else None

first = frame(1)
w, h = first.size
corners = [first.crop(b).resize((1, 1), Image.BOX).getpixel((0, 0)) for b in
           ((0, 0, 20, 20), (w - 20, 0, w, 20), (0, h - 20, 20, h), (w - 20, h - 20, w, h))]
bg = [sum(c[k] for c in corners) / 4 for k in range(3)]
gain = [TARGET[k] / bg[k] for k in range(3)]
print("background", [round(b, 1) for b in bg], "gain", [round(g, 4) for g in gain])
luts = [[min(255, round(v * g)) for v in range(256)] for g in gain]

def level(im):
    return Image.merge("RGB", [band.point(lut) for band, lut in zip(im.split(), luts)])

sizes = {"d": 0, "p": 0}
for i in range(1, TOTAL + 1):
    im = frame(i)
    if im is None: continue
    im = level(im)
    d = im if im.size == DESK else im.resize(DESK, Image.LANCZOS)
    d.save(os.path.join(out, "d", f"{i:04d}.webp"), "WEBP", quality=86, method=6)
    sizes["d"] += os.path.getsize(os.path.join(out, "d", f"{i:04d}.webp"))

for k in range(PHONE_N):
    i = round(1 + k * (TOTAL - 1) / (PHONE_N - 1))
    im = frame(i)
    if im is None: continue
    im = level(im).crop(PHONE_BOX).resize(PHONE, Image.LANCZOS)
    im.save(os.path.join(out, "p", f"{k + 1:04d}.webp"), "WEBP", quality=82, method=6)
    sizes["p"] += os.path.getsize(os.path.join(out, "p", f"{k + 1:04d}.webp"))

nd = len(os.listdir(os.path.join(out, "d"))); np_ = len(os.listdir(os.path.join(out, "p")))
print(f"desktop {nd} frames {sizes['d'] / 1e6:.2f} MB; phone {np_} frames {sizes['p'] / 1e6:.2f} MB")
