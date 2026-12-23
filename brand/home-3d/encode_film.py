# PNG frames from Blender -> the home hero's short film and its first and last pictures.
# usage: python encode_film.py <out_dir> <png_dir> [<png_dir with newer frames> ...]     (needs: pip install pillow imageio-ffmpeg)
#   film-d.mp4 / film-p.mp4: a loop at 30 fps, no sound: 7 s up to the nine tiles, REST frames there, then the return.
#   film-*-light.mp4: the same, smaller, for slow internet (src/components/hero-film.tsx chooses).
#   first-*.webp: frame 1, shown while the film loads. last-*.webp: the nine tiles, for reduced motion, data saver and very slow internet.
# A later folder wins, so a few re-rendered frames can sit in their own folder.
import os, subprocess, sys
import imageio_ffmpeg
from PIL import Image

out, dirs = sys.argv[1], sys.argv[2:]
LAST, REST, TOTAL = 210, 60, 233            # the nine tiles; how long they rest (2 s); the last frame of the return
FPS, TARGET = 30, 246                      # 246 = the page band, #f6f6f6
PHONE_BOX = (840, 0, 2010, 1350)           # in 2160x1350 render pixels, as encode_home.py
FULL, PHONE = (2160, 1350), (1170, 1350)   # the pictures, and the sharp films
FILMS = {                                  # name: (phone crop, size, x264 preset, crf)
    "film-d": (False, FULL, "slow", 26), "film-d-light": (False, (1280, 800), "medium", 28),
    "film-p": (True, PHONE, "slow", 28), "film-p-light": (True, (624, 720), "medium", 30),
}
os.makedirs(out, exist_ok=True)

def frame(i):
    for d in reversed(dirs):
        p = os.path.join(d, f"{i:04d}.png")
        if os.path.exists(p): return Image.open(p).convert("RGB")
    raise SystemExit(f"frame {i} is missing")

first = frame(1); w, h = first.size
PHONE_BOX = tuple(round(v * w / FULL[0]) for v in PHONE_BOX)   # a smaller test render works too
corners = [first.crop(b).resize((1, 1), Image.BOX).getpixel((0, 0)) for b in
           ((0, 0, 20, 20), (w - 20, 0, w, 20), (0, h - 20, 20, h), (w - 20, h - 20, w, h))]
gain = [TARGET / (sum(c[k] for c in corners) / 4) for k in range(3)]
luts = sum(([min(255, round(v * g)) for v in range(256)] for g in gain), [])

def fit(im, size): return im if im.size == size else im.resize(size, Image.LANCZOS)

enc = {name: subprocess.Popen([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{size[0]}x{size[1]}", "-r", str(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-an",
        "-c:v", "libx264", "-preset", preset, "-crf", str(crf), "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709",
        "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart", os.path.join(out, f"{name}.mp4")], stdin=subprocess.PIPE)
       for name, (_, size, preset, crf) in FILMS.items()}
for i in range(1, TOTAL + 1):
    im = frame(i).point(luts); views = {False: im, True: im.crop(PHONE_BOX)}
    for name, (phone, size, _, _) in FILMS.items():
        raw = fit(views[phone], size).tobytes()
        for _ in range(1 + REST if i == LAST else 1): enc[name].stdin.write(raw)
    if i in (1, LAST):
        for phone, size, tag in ((False, FULL, "d"), (True, PHONE, "p")):
            fit(views[phone], size).save(os.path.join(out, f"{'first' if i == 1 else 'last'}-{tag}.webp"), "WEBP", quality=86, method=6)
for e in enc.values():
    e.stdin.close()
    if e.wait(): raise SystemExit("ffmpeg failed")
for n in sorted(os.listdir(out)): print(n, round(os.path.getsize(os.path.join(out, n)) / 1024), "KB")
