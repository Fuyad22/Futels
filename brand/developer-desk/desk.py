"""The desk on the Futels Developer page (src/components/ledger-desk.tsx): once with a paper ledger, once with a tablet in
the same place. Everything is modelled here; the materials' toolbox is shared with brand/web-example/products.py.
Run (Blender 4.2):
  blender -b --factory-startup --python brand/developer-desk/desk.py -- <out folder> <names> [scale %] [samples] [desk]
names: wide-ledger, wide-tablet (computers), tall-ledger, tall-tablet (phones).
The ledger is rendered with empty pages, plus <name>-page.npy: where on the page each pixel is. ledger.py then writes
the handwriting on it, so the words can change without rendering again.
"""
import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

if os.name == "nt":  # render in the background: other programs go first
    import ctypes
    ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "web-example"))
import products as P  # noqa: E402  (reads the same arguments; none of its own pictures has these names)

TAU = math.tau
DESK = P.args[4] if len(P.args) > 4 else "wood"

# one unit is 10 cm. The page spread and the tablet's screen share the same rectangle (ledger.py and the page's CSS use it).
PAGE = (3.10, 2.12)          # both pages together, wide picture
TALL = (1.55, 2.12)          # one page, tall picture


# ---------------------------------------------------------------- materials
def wood(name="desk", dark="#35200f", mid="#664026", light="#8d6340", board=1.46):
    """An old varnished desk top made of boards. Each board is a flat cut through its own piece of tree, so the growth
    rings make long arches; on top come fibres, open pores, seams and a worn coat of varnish."""
    g = P.Shader(name)
    add, sub, mul, div = (lambda a, b, op=op: g.calc(op, a, b) for op in ("ADD", "SUBTRACT", "MULTIPLY", "DIVIDE"))
    sep = g.node("ShaderNodeSeparateXYZ", {"Vector": g.pos})
    x, y = sep.outputs[0], sep.outputs[1]
    place = div(add(y, 0.40), board)
    row = g.node("ShaderNodeMath", {0: place}, operation="FLOOR").outputs[0]
    dice = g.node("ShaderNodeTexWhiteNoise", {"W": add(row, 3.7)}, noise_dimensions="1D")
    own = g.node("ShaderNodeSeparateColor", {"Color": dice.outputs["Color"]})
    r1, r2, r3 = own.outputs[0], own.outputs[1], own.outputs[2]
    across = mul(sub(sub(place, row), 0.5), board)  # from the middle of the board
    along = add(x, mul(r1, 60.0))
    at = lambda sx, sy, v=None: g.node("ShaderNodeCombineXYZ", {"X": mul(along, sx), "Y": mul(v or across, sy), "Z": mul(row, 7.3)}).outputs[0]
    noise = lambda vec, d, r: g.node("ShaderNodeTexNoise", {"Vector": vec, "Scale": 1.0, "Detail": d, "Roughness": r}).outputs["Fac"]
    sway = mul(sub(noise(at(0.34, 0.9), 2.0, 0.5), 0.5), 0.42)
    u = add(across, sway)
    heart = sub(u, mul(sub(r2, 0.5), 0.9))  # where the middle of the tree is, often off centre
    deep = add(add(0.10, mul(r3, 0.5)), mul(g.node("ShaderNodeMath", {0: sub(mul(x, 0.115), mul(sub(r1, 0.5), 0.6))}, operation="ABSOLUTE").outputs[0], 1.0))
    ring = g.node("ShaderNodeMath", {0: add(mul(heart, heart), mul(deep, deep))}, operation="SQRT").outputs[0]
    band = lambda s, d: g.node("ShaderNodeTexNoise", {"W": add(mul(ring, s), mul(row, 5.1)), "Scale": 1.0, "Detail": d, "Roughness": 0.55}, noise_dimensions="1D").outputs["Fac"]
    years, lines = band(9.0, 2.0), band(34.0, 2.0)
    drift, fibre, hair, pores = noise(at(0.30, 1.6, u), 4.0, 0.55), noise(at(0.95, 17.0, u), 6.0, 0.64), noise(at(2.1, 62.0, u), 4.0, 0.68), noise(at(3.4, 120.0, u), 2.0, 0.6)
    c = g.mix(g.ease(years, 0.34, 0.66), dark, mid)
    c = g.mix(g.ease(drift, 0.40, 0.72, 0, 0.62), c, light)
    c = g.mix(g.ease(lines, 0.40, 0.26, 0, 0.62), c, P.tint(dark, -0.30))
    c = g.mix(g.ease(fibre, 0.52, 0.74, 0, 0.50), c, light)
    c = g.mix(g.ease(fibre, 0.44, 0.24, 0, 0.55), c, P.tint(dark, -0.25))
    c = g.mix(1.0, c, g.mix(g.ease(hair, 0.28, 0.70), "#b3a99f", "#ffffff"), "MULTIPLY")
    fine = noise(at(1.6, 175.0, u), 3.0, 0.72)
    c = g.mix(1.0, c, g.mix(g.ease(fine, 0.36, 0.64), "#a2968b", "#ffffff"), "MULTIPLY")
    c = g.mix(g.ease(fine, 0.60, 0.74, 0, 0.30), c, P.tint(light, 0.10))
    hole = g.ease(pores, 0.60, 0.645)
    c = g.mix(mul(hole, 0.72), c, P.tint(dark, -0.66))
    c = g.mix(1.0, c, g.mix(r3, "#d9d0c8", "#ffffff"), "MULTIPLY")
    edge = sub(board / 2, g.node("ShaderNodeMath", {0: across}, operation="ABSOLUTE").outputs[0])
    seam = g.ease(edge, 0.0095, 0.0035)
    c = g.mix(seam, c, "#120905")
    c = g.mix(g.ease(g.noise(1.1, 7, 0.66, 0.8), 0.58, 0.80, 0, 0.22), c, P.tint(light, 0.12))
    n = g.bump(fibre, 0.0040)
    n = g.bump(fine, 0.0016, n)
    n = g.bump(hole, -0.0030, n)
    n = g.bump(g.ease(edge, 0.020, 0.0), -0.020, n)
    n = g.bump(g.noise(2.6, 3), 0.005, n)
    dull = add(g.ease(g.noise(1.7, 6, 0.65, 0.6), 0.30, 0.72, 0.30, 0.48), mul(hole, 0.25))
    return g.done(g.skin(c, dull, n, spec=0.42, coat=0.15, coat_rough=0.25))


def rexine(name="desk", colour="#1f4b3f"):
    """The leathercloth many office desks here are covered with."""
    g = P.Shader(name)
    d, r = g.cells(26)
    pebble = g.ease(d, 0.05, 0.62)
    c = g.mix(g.ease(g.noise(0.7, 6, 0.6, 0.8), 0.3, 0.7), P.tint(colour, -0.16), P.tint(colour, 0.05))
    c = g.mix(g.calc("MULTIPLY", g.ease(pebble, 0.6, 1.0), 0.40), c, P.tint(colour, -0.42))
    c = g.mix(g.ease(g.noise(5, 6, 0.7), 0.60, 0.78, 0, 0.25), c, P.tint(colour, 0.20))
    n = g.bump(pebble, -0.0085)
    n = g.bump(g.noise(90, 3), 0.0010, n)
    n = g.bump(g.noise(0.8, 3), 0.03, n)
    return g.done(g.skin(c, g.ease(g.noise(2.0, 5), 0.3, 0.7, 0.44, 0.60), n, spec=0.38))


def leaf_of_paper(name="page", colour="#f4ecd9"):
    """Cheap ruled-book paper: a little yellow, more so at its edges, with fibres. Also writes down where each point is."""
    g = P.Shader(name)
    u, v = g.attr("u"), g.attr("v")
    c = g.mix(g.ease(g.noise(1.4, 6, 0.6, 0.5), 0.3, 0.72), P.tint(colour, -0.035), colour)
    c = g.mix(g.ease(g.noise(60, 5, 0.75), 0.56, 0.78, 0, 0.16), c, P.tint(colour, -0.22))
    edge = g.calc("MINIMUM", g.calc("MINIMUM", v, g.calc("SUBTRACT", 1.0, v)), g.calc("MINIMUM", u, g.calc("SUBTRACT", 1.0, u)))
    c = g.mix(g.ease(g.calc("ADD", edge, g.calc("MULTIPLY", g.calc("SUBTRACT", g.noise(4, 5), 0.5), 0.05)), 0.045, 0.0, 0, 0.45), c, "#dcc698")
    n = g.bump(g.noise(45, 5, 0.7), 0.0012)
    n = g.bump(g.noise(2.2, 4, 0.5), 0.010, n)
    out = g.node("ShaderNodeOutputAOV", {"Color": g.node("ShaderNodeCombineColor", {"Red": u, "Green": v, "Blue": 1.0}).outputs[0]})
    out.aov_name = "page"
    return g.done(g.skin(c, 0.92, n, spec=0.12))


def sheet_edges(name="edges"):
    """The sides of a few hundred sheets seen from above, where the pages fan out."""
    g = P.Shader(name)
    k = g.calc("ADD", g.attr("down"), g.calc("MULTIPLY", g.noise(2.4, 4), 0.10))
    line = lambda s, d: g.node("ShaderNodeTexNoise", {"W": k, "Scale": s, "Detail": d}, noise_dimensions="1D").outputs["Fac"]
    a, b = line(30.0, 3.0), line(9.0, 2.0)
    c = g.mix(g.ease(a, 0.36, 0.62), "#a8946c", "#efe4c8")
    c = g.mix(g.ease(b, 0.42, 0.28, 0, 0.5), c, "#8b7650")
    return g.done(g.skin(c, 0.9, g.bump(a, 0.004), spec=0.12))


def plastic(name, colour, rough=0.38, grain=0.0012, **more):
    g = P.Shader(name)
    return g.done(g.skin(colour, rough, g.bump(g.noise(85, 3), grain), **more))


def picture(g, path, at):
    im = bpy.data.images.load(path, check_existing=True)
    n = g.node("ShaderNodeTexImage", {"Vector": at}, image=im, extension="CLIP", interpolation="Cubic")
    return n.outputs[0], n.outputs[1]


# ---------------------------------------------------------------- shapes
def rounded(w, h, r, n=14):
    """The outline of a rounded rectangle, from the middle of its right side, counter-clockwise."""
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for a in np.radians(np.linspace(a0, a0 + 90, n)):
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return np.array(pts)


def block(name, w, h, r, prof, mat, loc=(0, 0, 0), turn=0.0, tilt=(0, 0), crisp=40, **values):
    """A rounded slab. `prof` goes from the outside bottom to the middle of the top: (inset, height)."""
    rows = []
    for inset, z in prof:
        k = min(inset, min(w, h) / 2 - 1e-5)  # a wider gap shows as a hairline
        o = rounded(w - 2 * k, h - 2 * k, max(r - k, 0.0005))
        rows.append(np.column_stack([o, np.full(len(o), z)]))
    V = np.array(rows).transpose(1, 0, 2)
    return P.grid(name, V, mat, loc, (tilt[0], tilt[1], turn), crisp=crisp, **values)


def soft_edge(b, top, bottom=0.0, n=6, dish=0.0):
    """A profile with rounded bottom and top edges of size b; `dish` sinks the middle of the top a little."""
    a = np.linspace(0, math.pi / 2, n)
    low = [(b - b * math.sin(t), bottom + b - b * math.cos(t)) for t in a]
    high = [(b - b * math.cos(t), top - b + b * math.sin(t)) for t in a]
    return [(9, bottom)] + low + high + [(b * 2.2, top - dish), (9, top - dish)]


def ledger(spread, tall=False):
    """An open account book: red cloth boards, two fans of pages that dip into the fold, sewn with white thread."""
    w, h = spread
    page_w = w if tall else w / 2
    shift = -page_w / 2 if tall else 0.0  # in the tall picture the right-hand page is in the middle
    cloth = P.cover_mat("cloth", "#8e1a1e", True)
    for side in (-1, 1):
        block("board", page_w + 0.115, h + 0.19, 0.035, soft_edge(0.014, 0.036), cloth, (shift + side * (page_w / 2 + 0.045), 0, 0.0))
    block("spine", 0.24, h + 0.19, 0.01, soft_edge(0.01, 0.026), cloth, (shift, 0, 0))
    paper, sides = leaf_of_paper(), sheet_edges()
    ny, nx = 90, 220
    y = np.linspace(-h / 2, h / 2, ny)[:, None]
    for side, top in ((-1, 0.255), (1, 0.225)):
        t = np.linspace(0, 1, nx) ** 1.35
        x = t[None, :] * page_w
        rise = 1 - np.exp(-(x / 0.21) ** 1.05)
        z = 0.050 + (top - 0.05) * rise * (1 - 0.30 * P.soft(x / page_w, 0.12, 1.0))
        z = z + 0.006 * np.sin(y * 2.3 + side) * P.soft(x, 0.1, 0.5) + 0.004 * np.sin(x * 5 + y * 3.1)
        corner = np.clip(1 - np.hypot((page_w - x) / 0.34, (h / 2 - y) / 0.30), 0, 1)
        if side == 1:
            z = z + 0.10 * corner ** 1.7  # a corner that has been turned many times
        u = (0.5 + side * x / w) if not tall else (x / w if side == 1 else x * 0 - 1)
        yy = y + 0 * x
        V = np.stack([shift + side * (x + 0 * y), yy, z + 0 * y], -1)
        mat = paper
        if tall and side == -1:
            mat = leaf_of_paper("other page")
        P.grid("page", V if side == 1 else V[::-1], mat, around=False, u=(u + 0 * y) if side == 1 else (u + 0 * y)[::-1], v=((0.5 - y / h) + 0 * x) if side == 1 else ((0.5 - y / h) + 0 * x)[::-1])
        # the sheets below, fanned out a little further each
        q = np.linspace(0, 1, 26)[None, :]
        wob = 0.006 * np.sin(y * 7 + side) + 0.004 * np.sin(y * 23)
        ex = page_w - 0.004 + (0.062 + wob) * q ** 0.8
        ez = z[:, -1:] * (1 - q) + 0.038 * q - 0.0015
        E = np.stack([shift + side * ex, y + 0 * q, ez + 0 * y], -1)
        P.grid("edges", E if side == 1 else E[::-1], sides, around=False, down=q + 0 * y)
        for end in (-1, 1):  # closes the pack at the top and bottom of the book
            zz = np.linspace(0, 1, 8)[:, None]
            row = 0 if end == -1 else -1
            top_line = V[row]
            F = np.stack([top_line[None, :, 0] + 0 * zz, np.full((8, nx), end * h / 2), 0.036 + (top_line[None, :, 2] - 0.0365) * zz], -1)
            P.grid("pack", F if end * side == -1 else F[::-1], sides, around=False, down=zz + 0 * F[..., 0])
    thread = plastic("thread", "#efe9dc", 0.8, 0.004)
    for i, y0 in enumerate(np.linspace(-h / 2 + 0.22, h / 2 - 0.22, 5)):
        P.sweep("thread", [(shift, y0 - 0.12, 0.050), (shift + 0.002, y0 - 0.06, 0.070), (shift, y0 + 0.06, 0.070), (shift - 0.002, y0 + 0.12, 0.050)], [0.008, 0.009, 0.008], [0.006, 0.006, 0.006], thread, sides=10)


def tablet(size, loc=(0, 0, 0)):
    """A plain tablet: metal back, black glass. The page puts the software on its screen."""
    w, h = size
    metal = P.Shader("metal")
    body = metal.done(metal.skin("#b9bcc0", 0.34, metal.bump(metal.noise(140, 3), 0.0005), metal=0.9))
    block("body", w, h, 0.165, soft_edge(0.022, 0.060), body, loc, crisp=60)
    g = P.Shader("glass front")
    front = g.done(g.skin("#060607", 0.045, spec=0.5, coat=0.3, coat_rough=0.02))
    block("front", w - 0.030, h - 0.030, 0.152, [(0, 0.0585), (0.0, 0.0612), (0.004, 0.0640), (0.010, 0.0648), (9, 0.0648)], front, loc, crisp=50)


def calculator(loc, turn=0.0):
    """A desk calculator that has been used for years, showing the ledger's total."""
    w, h = 1.02, 1.50
    m = Matrix.Translation(loc) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(math.radians(2.2), 4, "X")
    parts = [block("calc", w, h, 0.10, soft_edge(0.030, 0.150), plastic("case", "#d8d4c8", 0.42)),
             block("lid", w - 0.10, 0.42, 0.045, soft_edge(0.012, 0.172, 0.10), plastic("lid", "#33353a", 0.25, 0.0006), (0, 0.475, 0)),
             block("solar", 0.34, 0.095, 0.012, [(0, 0.171), (0, 0.1735), (9, 0.1735)], plastic("solar", "#2a1d1c", 0.10, 0.0), (0.22, 0.612, 0))]
    g = P.Shader("lcd")
    at = g.node("ShaderNodeCombineXYZ", {"X": g.calc("ADD", g.calc("DIVIDE", g.axis(0), 0.80), 0.5), "Y": g.calc("ADD", g.calc("DIVIDE", g.axis(1), 0.21), 0.5)}).outputs[0]
    ink, _ = picture(g, os.path.join(P.OUT, "lcd.png"), at)
    parts.append(block("lcd", 0.80, 0.21, 0.02, [(0, 0.171), (0, 0.1745), (9, 0.1745)], g.done(g.skin(g.mix(ink, "#a9b49a", "#1c2420"), 0.12, spec=0.5)), (0, 0.425, 0)))
    labels = os.path.join(P.OUT, "keys.png")
    colours = {"n": "#3b3e44", "o": "#6a6d74", "r": "#c4482c"}
    mats = {}
    for key, c in colours.items():
        k = P.Shader("key" + key)
        at = k.node("ShaderNodeCombineXYZ", {"X": k.attr("kx"), "Y": k.attr("ky")}).outputs[0]
        ink, _ = picture(k, labels, at)
        mats[key] = k.done(k.skin(k.mix(ink, c, "#f4f1ea"), 0.36, k.bump(k.noise(60, 3), 0.0008), spec=0.4))
    cols, rows = 5, 5
    for r in range(rows):
        for c in range(cols):
            x, y = -0.392 + c * 0.196, 0.145 - r * 0.172
            kind = "r" if (r == 0 and c < 2) else "o" if (c >= 3 or r == 0) else "n"
            pro = soft_edge(0.022, 0.205, 0.13, dish=0.008)
            kw, kh = 0.158, 0.132
            ring = []
            for inset, _ in pro:
                q = min(inset, kh / 2 - 0.001)
                ring.append(rounded(kw - 2 * q, kh - 2 * q, max(0.034 - q, 0.0005)))
            ring = np.array(ring).transpose(1, 0, 2)
            parts.append(block("key", kw, kh, 0.034, pro, mats[kind], (x, y, 0), kx=(c + 0.5 + ring[..., 0] / 0.196) / cols, ky=1 - (r + 0.5 - ring[..., 1] / 0.172) / rows))
    for o in parts:
        o.matrix_world = m @ Matrix.Translation(o.location)


def pen(tip, top, barrel="#f3f1ec", trim="#1f3f9e", loc_z=0.045, end_z=None):
    """A cheap ballpoint without its cap: white barrel, coloured ends, a metal point."""
    a, b = Vector((*tip, loc_z)), Vector((*top, loc_z if end_z is None else end_z))
    L = (b - a).length
    th = np.linspace(0, TAU, 60, endpoint=False)[:, None]

    def tube(name, pts, mat, sides=0):
        p, _ = P.even(np.array(pts), 0.006)
        r = p[None, :, 1] * (np.minimum(1.0, 0.96 / np.cos(((th) % (TAU / 6)) - TAU / 12)) if sides else 1.0)
        V = np.stack([r * np.cos(th), r * np.sin(th), p[None, :, 0] + 0 * th], -1)
        return P.grid(name, V, mat, a, (b - a).to_track_quat("Z", "Y").to_euler(), crisp=30)
    steel = P.Shader("steel")
    tube("point", [(0.0, 0.002), (0.012, 0.007), (0.05, 0.012), (0.055, 0.017), (0.14, 0.024)], steel.done(steel.skin("#c9b27a", 0.22, metal=1.0)))
    tube("grip", [(0.13, 0.022), (0.14, 0.031), (0.20, 0.037), (0.23, 0.038)], plastic("trim", trim, 0.25))
    tube("barrel", [(0.225, 0.0385), (0.23, 0.040), (L - 0.09, 0.040), (L - 0.085, 0.0385)], plastic("barrel", barrel, 0.20, coat=0.5, coat_rough=0.08), 6)
    tube("end", [(L - 0.095, 0.037), (L - 0.09, 0.0415), (L - 0.02, 0.0415), (L - 0.004, 0.034), (L, 0.0)], plastic("trim", trim, 0.25))


def slip(size, loc, turn, seed, lift=0.03):
    """A cash memo that has been folded in a shirt pocket."""
    w, h = size
    rnd = random.Random(seed)
    g = P.Shader("slip%d" % seed)
    at = g.node("ShaderNodeCombineXYZ", {"X": g.attr("u"), "Y": g.attr("v")}).outputs[0]
    ink, _ = picture(g, os.path.join(P.OUT, f"slip{seed}.png"), at)
    c = g.mix(1.0, P.tint(("#fbf6ea", "#f6ead0", "#f7e3e1")[seed % 3], 0), ink, "MULTIPLY")
    n = g.bump(g.noise(40, 4), 0.0012)
    n = g.bump(g.noise(1.8, 4), 0.02, n)
    m = g.done(g.skin(c, 0.85, n, spec=0.15))
    u, v = np.linspace(0, 1, 60)[None, :], np.linspace(0, 1, 80)[:, None]
    fold = rnd.uniform(0.45, 0.55)
    z = lift * (0.35 + 0.65 * np.abs(v - fold) / 0.5) ** 1.3 + 0.012 * np.sin(u * 5 + seed) * v + lift * 1.6 * (u ** 6 * v ** 6)
    V = np.stack([(u - 0.5) * w + 0 * v, (v - 0.5) * h + 0 * u, z + 0 * u], -1)
    P.grid("slip", V, m, loc, (0, 0, turn), around=False, u=u + 0 * v, v=v + 0 * u)


def paperweight(loc, r=0.36):
    """The solid glass dome that keeps papers from flying under the fan."""
    g = P.Shader("dome")
    clear = g.skin("#f3fbf8", 0.0, ior=1.5, clear=1.0, spec=0.5)
    m = g.done(P.see_through(g, clear, "#cfe0da"))
    p = [(0.0, 0.0), (r * 0.80, 0.0)] + [(r * math.cos(a) ** 0.92, 0.055 + r * 0.72 * math.sin(a)) for a in np.linspace(-0.12, math.pi / 2 - 0.02, 40)] + [(0.0, 0.055 + r * 0.72)]
    p, _ = P.even(np.array(p), 0.012)
    th = np.linspace(0, TAU, 160, endpoint=False)[:, None]
    P.grid("dome", np.stack([p[None, :, 0] * np.cos(th), p[None, :, 0] * np.sin(th), p[None, :, 1] + 0 * th], -1), m, loc)
    rnd = random.Random(3)
    air = [((rnd.gauss(0, r * 0.30), rnd.gauss(0, r * 0.30), 0.06 + rnd.random() * r * 0.35), (s, s, s), 0) for s in (rnd.uniform(0.005, 0.014) for _ in range(22))]
    b = P.grid  # small air bubbles in the glass
    o = P.bits("air", air, g.mat, 2, 0.0, 12)
    o.location = loc


def stamp(loc, turn=0.0):
    """A rubber stamp with a turned wooden handle."""
    g = P.Shader("turned")
    t = g.noise(7, 6, 0.6, 0.6, (1.0, 5.0, 1.0))
    m = g.done(g.skin(g.mix(g.ease(t, 0.35, 0.65), "#4f2812", "#8a4f27"), 0.42, g.bump(t, 0.004), spec=0.4, coat=0.2, coat_rough=0.25))
    o = block("mount", 0.62, 0.30, 0.02, soft_edge(0.012, 0.16, 0.03), m, loc, turn)
    p = P.curve([(0.105, 0.16), (0.095, 0.22), (0.060, 0.30), (0.055, 0.42), (0.085, 0.56), (0.135, 0.68), (0.150, 0.80), (0.115, 0.92), (0.0, 0.96)], 12)
    th = np.linspace(0, TAU, 90, endpoint=False)[:, None]
    P.grid("handle", np.stack([p[None, :, 0] * np.cos(th), p[None, :, 0] * np.sin(th), p[None, :, 1] + 0 * th], -1), m, loc)


# ---------------------------------------------------------------- the picture
def scene(field, sun_at=(-3.6, 3.1, 4.4)):
    s = P.stage()
    s.render.threads_mode, s.render.threads = "FIXED", 12
    s.view_settings.view_transform, s.view_settings.look = "AgX", "AgX - Medium High Contrast"
    s.view_settings.exposure = 0.30
    w = bpy.data.worlds.new("room")
    s.world, w.use_nodes = w, True
    nt = w.node_tree
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(os.path.join(bpy.utils.resource_path("LOCAL"), "datafiles", "studiolights", "world", "interior.exr"))
    co, mp = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Rotation"].default_value = (0, 0, math.radians(140))
    nt.links.new(co.outputs["Generated"], mp.inputs[0])
    nt.links.new(mp.outputs[0], env.inputs[0])
    nt.links.new(env.outputs[0], nt.nodes["Background"].inputs[0])
    nt.nodes["Background"].inputs[1].default_value = 0.34
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
    o = bpy.context.object
    o.scale = (30, 30, 1)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append({"wood": wood, "rexine": rexine, "slate": lambda: rexine("desk", "#2d3239")}[DESK]())
    d = -Vector(sun_at).normalized()
    q = d.to_track_quat("-Z", "Y")
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy, sun.angle, sun.color = 5.0, math.radians(1.9), (1.0, 0.90, 0.76)
    so = bpy.data.objects.new("sun", sun)
    so.rotation_euler = q.to_euler()
    bpy.context.collection.objects.link(so)
    # soft daylight from the same window
    a = bpy.data.lights.new("sky", "AREA")
    a.shape, a.size, a.size_y, a.energy, a.color = "RECTANGLE", 5.0, 4.0, 85, (0.92, 0.96, 1.0)
    ao = bpy.data.objects.new("sky", a)
    ao.location = Vector(sun_at) * 1.55
    ao.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(ao)
    # a tree outside throws a few soft leaves on the corner of the desk
    dark = P.plain("dark", "#000000", 1)
    rnd = random.Random(11)
    places = []
    for i in range(34):
        c = Vector((field[0] * rnd.uniform(-0.62, -0.18), field[1] * rnd.uniform(0.18, 0.75), 0)) - d * rnd.uniform(4.6, 6.4)
        places.append((c, q.to_matrix() @ Vector((rnd.uniform(0.2, 1), rnd.uniform(-0.9, 0.6), 0)), -d + Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), 0)) * 0.5, rnd.uniform(0.45, 0.8), rnd.uniform(0.07, 0.12)))
    o = P.leaves(places, dark, 5)
    for v in ("visible_camera", "visible_diffuse", "visible_glossy", "visible_transmission"):
        setattr(o, v, False)
    return s


def shoot(s, name, field, size, page=False):
    """Straight down, from far enough that lines stay straight."""
    lens = 110
    high = field[0] * lens / 36
    cd = bpy.data.cameras.new("c")
    cd.lens, cd.clip_end, cd.sensor_fit = lens, 200, "HORIZONTAL"
    co = bpy.data.objects.new("c", cd)
    co.location = (0, 0, high)
    bpy.context.collection.objects.link(co)
    s.camera = co
    s.render.resolution_x, s.render.resolution_y = size
    s.render.resolution_percentage = P.SCALE
    s.render.image_settings.file_format = "PNG"
    s.render.filepath = f"{P.OUT}/{name}.png"
    if os.environ.get("CROP"):
        x0, y0, x1, y1 = map(float, os.environ["CROP"].split(","))
        s.render.use_border = s.render.use_crop_to_border = True
        s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = x0, x1, 1 - y1, 1 - y0
        page = False
    layer = s.view_layers[0]
    if page:
        aov = layer.aovs.add()
        aov.name, aov.type = "page", "COLOR"
        s.use_nodes = True
        t = s.node_tree
        t.nodes.clear()
        r, c = t.nodes.new("CompositorNodeRLayers"), t.nodes.new("CompositorNodeComposite")
        t.links.new(r.outputs["Image"], c.inputs[0])
        f = t.nodes.new("CompositorNodeOutputFile")
        f.base_path, f.format.file_format, f.format.color_depth = P.OUT, "OPEN_EXR", "32"
        f.file_slots[0].path = name + "-page-"
        t.links.new(r.outputs["page"], f.inputs[0])
    bpy.ops.render.render(write_still=True)
    if page:
        exr = f"{P.OUT}/{name}-page-{s.frame_current:04d}.exr"
        im = bpy.data.images.load(exr)
        im.colorspace_settings.name = "Non-Color"
        px = np.empty(im.size[0] * im.size[1] * 4, "f")
        im.pixels.foreach_get(px)
        np.save(f"{P.OUT}/{name}-page.npy", px.reshape(im.size[1], im.size[0], 4)[::-1, :, :3].astype("f4"))
        bpy.data.images.remove(im)
        os.remove(exr)
    print("DONE", name, flush=True)


WIDE_FIELD, WIDE_SIZE = (6.20, 3.10), (2400, 1200)
TEA = (2.40, -0.72, 0)
TALL_FIELD, TALL_SIZE = (1.98, 2.75), (1080, 1500)


def tea(loc):
    P.tea_glass(loc)


def wide_ledger():
    s = scene(WIDE_FIELD)
    ledger(PAGE)
    tea(TEA)
    calculator((2.42, 0.62, 0), -0.09)
    pen((1.335, -1.005), (2.72, -1.40), loc_z=0.20, end_z=0.043)
    slip((1.00, 1.42), (-2.52, 0.60, 0.004), 0.16, 1)
    slip((0.94, 1.34), (-2.36, 0.34, 0.040), -0.13, 2, 0.022)
    slip((0.98, 1.40), (-2.55, 0.18, 0.075), 0.05, 3, 0.02)
    paperweight((-2.62, 0.48, 0.118))
    stamp((-2.40, -1.02, 0), 0.35)
    shoot(s, "wide-ledger", WIDE_FIELD, WIDE_SIZE, True)


def wide_tablet():
    s = scene(WIDE_FIELD)
    tablet((PAGE[0] + 0.20, PAGE[1] + 0.20))
    tea(TEA)
    shoot(s, "wide-tablet", WIDE_FIELD, WIDE_SIZE)


def tall_ledger():
    s = scene(TALL_FIELD)
    ledger(TALL, True)
    pen((0.52, -1.02), (1.72, -1.55), loc_z=0.20, end_z=0.043)
    shoot(s, "tall-ledger", TALL_FIELD, TALL_SIZE, True)


def tall_tablet():
    s = scene(TALL_FIELD)
    tablet((TALL[0] + 0.16, TALL[1] + 0.18))
    shoot(s, "tall-tablet", TALL_FIELD, TALL_SIZE)


JOBS = {"wide-ledger": wide_ledger, "wide-tablet": wide_tablet, "tall-ledger": tall_ledger, "tall-tablet": tall_tablet}
for key in P.NAMES or []:
    JOBS[key]()
