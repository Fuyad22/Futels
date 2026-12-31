"""The printed sides of the boxes and cards on the Futels Store shelf (shelf.py wraps them around the boxes).

Everything comes from the real thing: the symbols are the icon files in public/icons/products, the wordmark is
brand/logo-enhanced, the letters are the website's heading font. One centimetre is 50 pixels.
Run: python brand/store-shelf/prints.py <out folder>      (needs Chrome and Pillow)
Writes front-, side- and card-<product>.png, sketch.png, and relief-<...>.png: white where the symbol is pressed into the card.
"""
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(sys.argv[1]).resolve()
CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
CM = 50
BOX, SIDE, CARD, SHEET = (17, 24), (8, 24), (18, 18.5), (14, 20)      # centimetres, as in shelf.py

# product: name on the print, the colour of its sides (the middle colour of its icon), and for cards the address it opens
BOXES = {"shield": ("Shield", "#27a387"), "agriculture": ("Agriculture", "#5fb548"), "climate": ("Climate", "#3e8bd2"), "education": ("Education", "#4a93ff")}
CARDS = {"ai": ("AI", "futels-ai"), "security": ("Security", "futels-security"), "library": ("Library", "futels-library")}


def symbol(slug):
    """The icon without its white square; ids get the product's name, because all of them stand in one page."""
    s = (ROOT / f"public/icons/products/futels-{slug}.svg").read_text("utf8")
    s = re.sub(r'<rect width="100" height="100" fill="url\(#bg\)"/>', "", s)
    s = re.sub(r'id="(\w+)"', rf'id="{slug}-\1"', s)
    return re.sub(r"(url\(|href=\")#(\w+)", rf"\1#{slug}-\2", s)


LOGO = (ROOT / "brand/logo-enhanced/svg/futels-logo.svg").read_text("utf8")

# A first idea drawn by hand: what somebody brings to us when nothing on the shelf fits.
SKETCH = """<svg viewBox="0 0 140 200" fill="none" stroke="#33415f" stroke-width=".85" stroke-linecap="round" stroke-linejoin="round">
<g stroke="#b9cbe6" stroke-width=".22">%s</g>
<path d="M17 27.6c30-.7 71-.9 106.3-.2.7 16 .6 33.4.2 49.6-34 .8-72 .5-106.7 0-.5-16.600-.3-33 .2-49.4z"/><path d="M16.800 38.300c35 .4 70 .3 106.500-.3"/>
<path d="M22.200 32.700h.6M27 32.900h.6M31.800 32.700h.6" stroke-width="1.9"/><path d="M41 33.200c16-.5 33-.2 48 .1"/>
<path d="M23 45.200c9-.4 17.600-.3 26.400.1.3 7.800.2 16-.1 24-8.700.4-17.500.3-26.400-.1-.3-8-.2-16.200.1-24z"/><path d="M23.500 68.500l8.600-11.800 5.600 6.300 4.400-4.700 6.800 9.900"/><path d="M42.700 51a2.300 2.300 0 1 0 .1 0"/>
<path d="M57 48.400c12.500-.4 25.600-.2 38.300.1M57 54.600c18-.5 36.400-.3 55 .1M57 60.300c16-.4 31.800-.2 47 .1"/>
<path d="M57.200 65.300c7-.3 13.900-.2 20.800 0 .3 1.900.2 3.700 0 5.600-6.900.2-13.900.2-20.800 0-.2-1.800-.2-3.700 0-5.600z"/>
<path d="M28 96.500c7-.3 14-.2 21 0M28 104c11-.4 22.300-.2 33.300 0M28 111.700c9-.3 18.200-.2 27.300 0"/><path d="M19.500 96.400l1.500 1.700 3-3.900M19.500 104l1.500 1.700 3-3.900M19.700 110.300h3.200v3.100h-3.200z"/>
<path d="M78 118.600c-.3-9 .1-18 .2-27M78 118.600c14.700.4 29.300.2 44-.1"/><path d="M84.500 118v-9.500h5v9.600M94.700 118v-15.300h5v15.500M105 118v-12.200h5v12.300M115 118V98.500h5v19.700"/>
<path d="M46 80.300c-3.500 4-5.800 7.600-7.200 11.200M36.600 88l2 3.900 4-1.900"/></g></svg>"""
SKETCH = SKETCH.replace("</g></svg>", "</svg>") % "".join([f'<path d="M0 {y}h140"/>' for y in range(5, 200, 5)] + [f'<path d="M{x} 0v200"/>' for x in range(5, 140, 5)])

faces = []
for k, (name, colour) in BOXES.items():
    faces.append((f"front-{k}", BOX, f'<i class="logo">{LOGO}</i><i class="sym">{symbol(k)}</i><b>{name}</b>', "front"))
    faces.append((f"side-{k}", SIDE, f"<b>Futels {name}</b>", f"side;background:{colour}"))
for k, (name, path) in CARDS.items():
    faces.append((f"card-{k}", CARD, f'<i class="bar"><u></u><u></u><u></u><s>futels.com/{path}</s></i><i class="sym">{symbol(k)}</i><b>{name}</b>', "card"))
faces.append(("sketch", SHEET, SKETCH, "sheet"))

x, spots, html = 0, {}, []
for name, (w, h), inside, kind in faces:
    cls, _, style = kind.partition(";")
    spots[name] = (x, 0, x + round(w * CM), round(h * CM))
    html.append(f'<div class="{cls}" style="left:{x}px;width:{w * CM}px;height:{h * CM}px;{style}">{inside}</div>')
    x += round(w * CM) + 20

CSS = f"""
@font-face {{ font-family: Flex; src: url("{(ROOT / 'brand/source/GoogleSansFlex-headings.woff2').as_uri()}"); font-weight: 400 700; }}
* {{ box-sizing: border-box; font-style: normal; text-decoration: none; }}
body {{ margin: 0; background: #888; font: 600 {2.3 * CM}px/1 Flex; letter-spacing: -.02em; color: #121212; }}
div {{ position: absolute; top: 0; background: #fff; overflow: hidden; }}
i {{ position: absolute; display: block; }} svg {{ display: block; width: 100%; height: 100%; }}
b {{ position: absolute; font-weight: 600; white-space: nowrap; }}
.logo {{ left: {1.35 * CM}px; top: {1.35 * CM}px; width: {4.9 * CM}px; aspect-ratio: 401 / 104; }}
.front .sym {{ left: {0.5 * CM}px; top: {4.1 * CM}px; width: {16 * CM}px; height: {16 * CM}px; }}
.front b, .card b {{ left: {1.45 * CM}px; bottom: {1.35 * CM}px; }}
.side b {{ color: #fff; font-size: {2.15 * CM}px; left: 50%; top: {1.5 * CM}px; transform-origin: 0 0; transform: rotate(90deg) translateY(-50%); }}
.bar {{ inset: 0 0 auto; height: {2.3 * CM}px; background: #e6e8eb; display: flex; align-items: center; gap: {0.42 * CM}px; padding: 0 {0.9 * CM}px; }}
.bar u {{ width: {0.62 * CM}px; aspect-ratio: 1; border-radius: 50%; background: #a9adb4; }}
.bar s {{ flex: 1; height: {1.4 * CM}px; margin-left: {0.35 * CM}px; border-radius: {0.7 * CM}px; background: #fff; font: 500 {0.86 * CM}px/{1.38 * CM}px Flex; letter-spacing: 0; padding-left: {0.65 * CM}px; color: #3a3d43; }}
.card b {{ bottom: {1.9 * CM}px; }}
.card .sym {{ left: {3.1 * CM}px; top: {2.45 * CM}px; width: {11.8 * CM}px; height: {11.8 * CM}px; }}
.sheet {{ background: #fdfdfb; }}
"""
RELIEF = "body{background:#000}div{background:#000!important}b,.logo,.bar,.sheet svg{visibility:hidden}.sym svg{filter:brightness(0) invert(1)}.sym feDropShadow{flood-opacity:0}"


def sheet(extra, name):
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
        page = Path(d) / "p.html"
        page.write_text(f'<!doctype html><meta charset="utf-8"><style>{CSS}{extra}</style>' + "".join(html), "utf8")
        png = OUT / name
        subprocess.run([CHROME, "--headless=new", f"--user-data-dir={d}/c", "--no-first-run", "--hide-scrollbars", f"--window-size={x},{24 * CM}",
                        "--virtual-time-budget=4000", f"--screenshot={png}", page.as_uri()], check=True, capture_output=True, timeout=50)
        return Image.open(png).convert("RGB")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for extra, before in (("", ""), (RELIEF, "relief-")):
        im = sheet(extra, "all.png")
        for name, box in spots.items():
            if not before or name.startswith(("front", "card")):
                im.crop(box).save(OUT / f"{before}{name}.png")
    print(len(spots), "faces,", x, "pixels wide")
