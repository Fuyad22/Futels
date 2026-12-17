# compare rendered shape colours with the icon colours; fit measured_lin = K*icon_lin + R per channel
import json, sys, glob, os
from PIL import Image
d = sys.argv[1]
def lin(v): v /= 255; return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
rows = []
for j in sorted(glob.glob(os.path.join(d, "calib-*.json"))):
    im = Image.open(j[:-5] + ".png").convert("RGB")
    for s in json.load(open(j)):
        x, y = int(round(s["px"])), int(round(s["py"]))
        px = [im.getpixel((x + i, y + k)) for i in range(-2, 3) for k in range(-2, 3)]
        m = [sum(p[c] for p in px) / len(px) for c in range(3)]
        rows.append((s["shape"], s["rgb"], m))
worst = 0
for name, e, m in rows:
    de = max(abs(e[c] - m[c]) for c in range(3)); worst = max(worst, de)
    print(f"{name:22s} icon #{''.join('%02X' % round(v) for v in e)}  3D #{''.join('%02X' % round(v) for v in m)}  off {de:5.1f}")
print("worst channel difference:", round(worst, 1), "of 255")
bg = Image.open(sorted(glob.glob(os.path.join(d, "calib-*.png")))[0]).convert("RGB").getpixel((5, 5)); print("background", bg)
K, R = [], []
for c in range(3):
    X = [lin(e[c]) for _, e, _ in rows]; Y = [lin(m[c]) for _, _, m in rows]
    n = len(X); mx, my = sum(X) / n, sum(Y) / n
    k = sum((x - mx) * (y - my) for x, y in zip(X, Y)) / sum((x - mx) ** 2 for x in X); K.append(k); R.append(my - k * mx)
print("fit K", ",".join("%.4f" % k for k in K), " R", ",".join("%.4f" % r for r in R))
