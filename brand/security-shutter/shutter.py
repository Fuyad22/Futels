"""The shop front on the Futels Security page (src/components/shop-front.tsx): a painted roller shutter, an enamel
address plate and five padlocks, each one shut, not quite shut and open. Everything is modelled here; the materials'
toolbox is shared with brand/web-example/products.py. One unit is 1 cm, and the camera looks straight at the shutter
without perspective, so the page can put the locks wherever it needs them.
Run (Blender 4.2):
  blender -b --factory-startup --python brand/security-shutter/shutter.py -- <out folder> <names> [scale %] [samples]
names: wide, tall (the shutter), plate, plate-wide (the address plate), "locks": hasp, ring and lock-<1 to 5>-<shut|loose|open>, and
"grades": grade-<a to f> (the hanging sign) and rung-<a to f> (the plate in the report); letters.png holds their letters.
All but the shutter have a clear background; the locks and the grade signs bring their own shadow. encode.py makes the .webp files.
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

PITCH = 4.8                       # one slat of the shutter
SWELL = 0.62                      # how far a slat stands out
STAND = (math.pi / 2, 0, 0)       # turns something modelled lying down to face the camera
PAINT = "#1d2e55"


# ---------------------------------------------------------------- materials
def edges(g, r=0.10, lo=0.995, hi=0.93):
    """Where a corner or an edge is: the places hands and weather wear first."""
    b = g.node("ShaderNodeBevel", {"Radius": r}, samples=6).outputs[0]
    n = g.node("ShaderNodeNewGeometry").outputs["Normal"]
    return g.ease(g.node("ShaderNodeVectorMath", {0: b, 1: n}, operation="DOT_PRODUCT").outputs["Value"], lo, hi)


def corners(g, r=0.5):
    """Where dirt stays: the inner corners (0 open, 1 deep inside)."""
    a = g.node("ShaderNodeAmbientOcclusion", {"Distance": r}, samples=6).outputs["AO"]
    return g.ease(a, 0.80, 0.30)


def shutter_paint(name="paint", colour=PAINT):
    """Shop-shutter enamel after some years: chalky from the sun, rubbed bright where the slats roll past each other,
    chipped to the red primer, streaked by rain and black in the joints."""
    g = P.Shader(name)
    crest, joint, own = g.attr("crest"), g.attr("joint"), g.attr("own")
    mul, add, sub = (lambda a, b, op=op: g.calc(op, a, b) for op in ("MULTIPLY", "ADD", "SUBTRACT"))
    big, mid = g.noise(0.035, 5, 0.6, 0.8), g.noise(0.16, 6, 0.62, 0.4)
    c = g.mix(g.ease(add(big, mul(sub(own, 0.5), 0.26)), 0.34, 0.68), P.tint(colour, -0.24), P.tint(colour, 0.075))
    c = g.mix(g.ease(add(mid, mul(sub(own, 0.5), 0.10)), 0.50, 0.78, 0, 0.24), c, "#56688f")               # chalk
    c = g.mix(g.ease(g.noise(1.0, 5, 0.6, stretch=(0.55, 1, 0.035)), 0.54, 0.74, 0, 0.26), c, P.tint(colour, -0.52))  # rain
    fine = g.noise(1.0, 4, 0.7, stretch=(0.22, 1, 17.0))                    # long rubbing marks
    rub = mul(g.ease(crest, 0.72, 0.99), g.ease(mid, 0.36, 0.66))
    c = g.mix(mul(mul(rub, g.ease(fine, 0.52, 0.72)), 0.34), c, "#7f90b0")
    deep = mul(g.ease(g.noise(1.0, 3, 0.72, stretch=(0.10, 1, 9.0)), 0.665, 0.70), g.ease(g.noise(0.09, 4, 0.6), 0.48, 0.60))
    c = g.mix(mul(deep, 0.62), c, "#98a3b5")
    chip_n = add(mul(g.noise(0.62, 7, 0.68, 0.5), 0.8), mul(g.noise(5.0, 4, 0.7), 0.2))
    near = add(mul(g.ease(crest, 0.5, 1.0), 0.012), mul(g.ease(joint, 0.4, 1.0), 0.030))
    chip = g.ease(add(chip_n, near), 0.642, 0.652)
    ring = g.ease(add(chip_n, near), 0.616, 0.642)
    c = g.mix(mul(ring, 0.45), c, P.tint(colour, -0.55))
    metal = g.mix(g.ease(g.noise(1.6, 6, 0.7), 0.38, 0.62), "#5a3322", "#7d5a48")
    c = g.mix(chip, c, metal)
    c = g.mix(g.ease(joint, 0.35, 1.0, 0, 0.93), c, "#05080f")
    up = g.node("ShaderNodeSeparateXYZ", {"Vector": g.node("ShaderNodeNewGeometry").outputs["Normal"]}).outputs[2]
    dust = mul(g.ease(up, 0.30, 0.86), g.ease(g.noise(0.5, 6, 0.66), 0.30, 0.70, 0.35, 1.0))
    c = g.mix(mul(dust, 0.26), c, "#7c7b78")
    n = g.bump(g.noise(1.0, 4, 0.6, stretch=(1.0, 1, 5.0)), 0.018)          # brush marks
    n = g.bump(g.noise(7.0, 3, 0.6), 0.004, n)
    n = g.bump(add(chip, deep), -0.030, n)
    rough = add(add(0.40, mul(dust, 0.30)), add(g.ease(mid, 0.3, 0.7, -0.05, 0.12), mul(chip, 0.25)))
    return g.done(g.skin(c, rough, n, spec=0.42))


def hasp_paint(name="hasp", colour=PAINT):
    """The same paint on the iron plate, worn through at its edges."""
    g = P.Shader(name)
    e = edges(g, 0.16)
    worn = g.ease(g.calc("ADD", e, g.calc("MULTIPLY", g.calc("SUBTRACT", g.noise(2.4, 6, 0.7), 0.5), 0.9)), 0.42, 0.62)
    c = g.mix(g.ease(g.noise(0.3, 6, 0.6), 0.34, 0.68), P.tint(colour, -0.52), P.tint(colour, -0.26))
    iron = g.mix(g.ease(g.noise(1.4, 6, 0.7), 0.40, 0.62), "#4b2d20", "#85807b")
    c = g.mix(worn, c, iron)
    c = g.mix(g.calc("MULTIPLY", corners(g, 0.6), 0.85), c, "#090b10")
    n = g.bump(g.noise(0.45, 2, 0.5), 0.010)
    n = g.bump(g.noise(6.0, 3, 0.6), 0.0015, n)
    n = g.bump(worn, -0.022, n)
    return g.done(g.skin(c, g.mix(worn, "#8a8a8a", "#8f8f8f"), n, spec=0.4, metal=g.calc("MULTIPLY", worn, 0.55)))


def metal(name, colour, tarnish, rough=0.27, age=0.45, scratches=0.012, grain=None, dirt="#1c130a", ring=False):
    """Bare metal that has hung outside and been handled: tarnish in patches, bright edges, scratches both ways."""
    g = P.Shader(name)
    mul, add = (lambda a, b, op=op: g.calc(op, a, b) for op in ("MULTIPLY", "ADD"))
    cloud, mid = g.noise(0.34, 6, 0.62, 0.9), g.noise(1.7, 6, 0.66)
    c = g.mix(g.ease(cloud, 0.36, 0.66, 0, age), colour, tarnish)
    c = g.mix(g.ease(mid, 0.52, 0.74, 0, age * 0.7), c, P.tint(tarnish, -0.25))
    d, r = g.cells(2.6)
    c = g.mix(mul(mul(g.ease(d, 0.20, 0.08), g.ease(r, 0.80, 0.82)), 0.55), c, P.tint(tarnish, -0.55))  # spots
    e = edges(g, 0.14)
    c = g.mix(mul(e, 0.75), c, P.tint(colour, 0.22))
    c = g.mix(mul(corners(g, 0.45), 0.80), c, dirt)
    a = g.noise(1.0, 3, 0.7, stretch=(0.5, 16.0, 1.0))
    b = g.noise(1.0, 3, 0.7, 0.2, at=g.node("ShaderNodeMapping", {"Vector": g.pos, "Rotation": (0, 0, 1.1), "Scale": (0.6, 13.0, 1.0)}).outputs[0])
    lines = add(g.ease(a, 0.62, 0.70), g.ease(b, 0.63, 0.72))
    n = g.bump(g.noise(0.9, 3), 0.020)
    n = g.bump(lines, -scratches, n)
    if grain:
        n = g.bump(g.noise(1.0, 2, 0.6, stretch=grain), 0.007, n)
    if ring:  # a circle turned into the face
        at = g.node("ShaderNodeSeparateXYZ", {"Vector": g.pos})
        q = g.calc("SQRT", add(mul(at.outputs[0], at.outputs[0]), mul(at.outputs[1], at.outputs[1])))
        cut = g.ease(g.calc("ABSOLUTE", g.calc("SUBTRACT", q, 1.62)), 0.085, 0.045)
        n = g.bump(cut, -0.09, n)
        c = g.mix(mul(cut, 0.72), c, dirt)
    rr = add(g.ease(cloud, 0.3, 0.7, rough - 0.05, rough + 0.16), mul(lines, 0.10))
    return g.done(g.skin(c, rr, n, metal=1.0))


def iron(name="iron"):
    """Black iron, brown with rust where the blacking has gone."""
    g = P.Shader(name)
    m = g.calc("ADD", g.noise(0.5, 7, 0.68, 0.7), g.calc("MULTIPLY", edges(g, 0.2), 0.16))
    rust = g.ease(m, 0.52, 0.66)
    c = g.mix(g.ease(g.noise(1.4, 5), 0.3, 0.7), "#17181b", "#2c2d31")
    brown = g.mix(g.ease(g.noise(2.6, 6, 0.7), 0.36, 0.64), "#4a2716", "#8a4f2b")
    c = g.mix(rust, c, brown)
    c = g.mix(g.calc("MULTIPLY", corners(g, 0.5), 0.8), c, "#070605")
    n = g.bump(g.noise(1.2, 4, 0.55), 0.016)
    n = g.bump(g.calc("MULTIPLY", rust, g.noise(9, 4, 0.7)), 0.030, n)
    return g.done(g.skin(c, g.mix(rust, "#6a6a6a", "#d8d8d8"), n, spec=0.5, metal=g.ease(rust, 0, 1, 0.55, 0.05)))


def charcoal(name="charcoal", colour="#23272e"):
    """Dark stove paint on an iron lock, rubbed through to the metal at its edges."""
    g = P.Shader(name)
    e = edges(g, 0.17)
    worn = g.ease(g.calc("ADD", e, g.calc("MULTIPLY", g.calc("SUBTRACT", g.noise(2.0, 6, 0.7), 0.5), 0.9)), 0.50, 0.64)
    c = g.mix(g.ease(g.noise(0.5, 5, 0.6), 0.34, 0.68), P.tint(colour, -0.22), P.tint(colour, 0.06))
    lines = g.ease(g.noise(1.0, 3, 0.7, stretch=(0.7, 15.0, 1.0)), 0.665, 0.70)
    c = g.mix(g.calc("MULTIPLY", lines, 0.55), c, "#777d86")
    c = g.mix(worn, c, g.mix(g.ease(g.noise(2.4, 5, 0.7), 0.42, 0.62), "#9b9da1", "#5d4334"))
    c = g.mix(g.calc("MULTIPLY", corners(g, 0.5), 0.85), c, "#08090a")
    n = g.bump(g.noise(0.5, 2, 0.5), 0.010)
    n = g.bump(g.calc("ADD", worn, lines), -0.016, n)
    return g.done(g.skin(c, g.mix(worn, "#787878", "#6e6e6e"), n, spec=0.5, metal=g.calc("MULTIPLY", worn, 0.85), coat=0.15, coat_rough=0.32))


def lettering(g, letter, x, y, tall):
    """Where the paint of one letter is (letters.png), `tall` high and with its middle at x, y."""
    im = bpy.data.images.load(os.path.join(HERE, "letters.png"), check_existing=True)
    im.colorspace_settings.name = "Non-Color"
    cell, (wide, high) = "ABCDF".index(letter.upper()), im.size
    px = np.empty(wide * high * 4, "f")
    im.pixels.foreach_get(px)
    ink = px.reshape(high, wide, 4)[:, cell * high:(cell + 1) * high, 0] > 0.5
    cols, rows = np.where(ink.any(0))[0], np.where(ink.any(1))[0]
    k = 710 / tall                                              # all letters have the same size: 710 is how high an F is
    at = g.node("ShaderNodeSeparateXYZ", {"Vector": g.pos})
    u = g.calc("MULTIPLY_ADD", g.calc("SUBTRACT", at.outputs[0], x), k / high, (cols[0] + cols[-1] + 1) / 2 / high)
    v = g.calc("MULTIPLY_ADD", g.calc("SUBTRACT", at.outputs[1], y), k / high, (rows[0] + rows[-1] + 1) / 2 / high)
    spot = g.node("ShaderNodeCombineXYZ", {"X": g.calc("DIVIDE", g.calc("ADD", u, float(cell)), wide / high), "Y": v}).outputs[0]
    paint = g.node("ShaderNodeTexImage", {"Vector": spot}, image=im, extension="CLIP").outputs[0]
    return g.calc("MULTIPLY", paint, g.calc("LESS_THAN", g.calc("ABSOLUTE", g.calc("SUBTRACT", u, 0.5)), 0.5))


def enamel(half=6.0, name="enamel", field="#f3f3ec", ink="#27427a", letter=None, paper=None, gloss=1.0):
    """Glass on iron, like a house number: white, with a blue line, chipped at its corners. `half` is half its width.
    On a grade sign the ink is white, and there is more of it: the letter (which one, its middle, its height) and an empty
    field to write on, `paper`: from there to the right (0) or down (1)."""
    g = P.Shader(name)
    inset = g.attr("inset")
    mul, add, sub = (lambda a, b, op=op: g.calc(op, a, b) for op in ("MULTIPLY", "ADD", "SUBTRACT"))
    at = g.node("ShaderNodeSeparateXYZ", {"Vector": g.pos})
    x = sub(g.calc("ABSOLUTE", at.outputs[0]), half - 6.0)   # so that both ends look the same on a plate of any width
    wob = mul(sub(g.noise(3.0, 3), 0.5), 0.018)
    line = g.ease(g.calc("ABSOLUTE", add(sub(inset, 0.47), wob)), 0.075, 0.060)
    if letter:
        way, start = paper
        side = 0.02 if way == 0 else -0.02
        empty = mul(g.ease(add(at.outputs[way], wob), start - side, start + side), g.ease(inset, 0.45, 0.49))
        line = g.calc("MAXIMUM", g.calc("MAXIMUM", line, empty), lettering(g, *letter))
    c = g.mix(line, field, ink)
    end = g.ease(x, 3.9, 5.2)
    c = g.mix(mul(g.ease(g.noise(0.8, 6, 0.65, 0.6), 0.52, 0.76, 0, 0.30), end), c, "#cdbf9f" if not letter else P.tint(field, -0.35))
    big = add(mul(g.noise(1.15, 6, 0.62, 0.3), 0.84), mul(g.noise(9, 3, 0.7), 0.16))
    chip_v = add(big, add(g.ease(inset, 0.42, 0.0, 0, 0.11), g.ease(x, 4.0, 5.6, -0.30, 0.025)))
    chip, halo = g.ease(chip_v, 0.652, 0.660), g.ease(chip_v, 0.630, 0.652)
    c = g.mix(mul(halo, 0.55), c, "#8d9099")
    c = g.mix(chip, c, g.mix(g.ease(g.noise(5, 5, 0.7), 0.4, 0.62), "#1b1310", "#5a2f1a"))
    n = g.bump(g.noise(0.35, 2), 0.010)   # any more, and the room mirrored in it breaks up into blotches
    n = g.bump(chip, -0.05, n)
    if letter:
        n = g.bump(line, 0.012, n)
    return g.done(g.skin(c, g.mix(chip, "#1f1f1f", "#d0d0d0"), n, spec=0.4 * gloss, coat=g.ease(chip, 0, 1, 0.25 * gloss, 0.0), coat_rough=0.16))


def concrete():
    g = P.Shader("concrete")
    c = g.mix(g.ease(g.noise(0.10, 7, 0.66, 0.6), 0.32, 0.70), "#4a4743", "#837d74")
    c = g.mix(g.ease(g.noise(1.1, 7, 0.72), 0.52, 0.72, 0, 0.6), c, "#35322f")
    n = g.bump(g.noise(1.6, 8, 0.72), 0.10)
    d, r = g.cells(1.7)
    n = g.bump(g.calc("MULTIPLY", g.ease(d, 0.24, 0.06), g.ease(r, 0.72, 0.74)), -0.12, n)
    return g.done(g.dry(c, n, 0.02))


# ---------------------------------------------------------------- shapes
def rounded(w, h, r, n=16):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for a in np.radians(np.linspace(a0, a0 + 90, n)):
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return np.array(pts)


def box(w, h, r):
    """A rounded rectangle for `plate_of`, at any distance from its edge."""
    return lambda k: rounded(w - 2 * k, h - 2 * k, max(r - k, 0.002))


def plate_of(name, outline, prof, mat, loc=(0, 0, 0), rot=STAND, crisp=48, **values):
    """A solid with any outline, counter-clockwise (points, or `box`). `prof` goes from the back's middle round the edge
    to the front's middle: (inset, height); an inset of 9 or more means the middle."""
    shape = outline if callable(outline) else None
    o = shape(0) if shape else np.asarray(outline, float)
    t = np.roll(o, -1, 0) - np.roll(o, 1, 0)
    t /= np.maximum(np.linalg.norm(t, axis=1), 1e-9)[:, None]
    inward = np.column_stack([-t[:, 1], t[:, 0]])
    mid = o.mean(0)
    rows, ins = [], []
    for inset, z in prof:
        q = mid + (o - mid) * 1e-4 if inset >= 9 else shape(inset) if shape else o + inward * inset
        rows.append(np.column_stack([q, np.full(len(q), z)]))
        ins.append(np.full(len(q), min(inset, 3.0)))
    V, I = np.array(rows).transpose(1, 0, 2), np.array(ins).T
    return P.grid(name, V, mat, loc, rot, crisp=crisp, inset=I, **values)


def soft_edge(b, top, bottom=0.0, n=7, more=()):
    a = np.linspace(0, math.pi / 2, n)
    low = [(b - b * math.sin(t), bottom + b - b * math.cos(t)) for t in a]
    high = [(b - b * math.cos(t), top - b + b * math.sin(t)) for t in a]
    last = more[-1] if more else (b, top)  # two more rings on the flat, so that it is lit as a flat face
    return [(9, bottom), (b + 0.10, bottom), (b + 0.02, bottom)] + low + high + list(more) + [(last[0] + 0.03, last[1]), (last[0] + 0.12, last[1]), (9, last[1])]


def dome(name, r, h, mat, loc, rot=STAND):
    a = np.linspace(0, math.pi / 2, 9)
    ring = np.column_stack([np.cos(np.linspace(0, P.TAU, 40, endpoint=False)), np.sin(np.linspace(0, P.TAU, 40, endpoint=False))]) * r
    return plate_of(name, ring, [(0, 0)] + [(r - r * math.cos(t), h * math.sin(t)) for t in a[:-1]] + [(9, h)], mat, loc, rot)


def words(text, size, mat, loc, rise=0.06):
    cu = bpy.data.curves.new(text, "FONT")
    cu.body, cu.size, cu.align_x, cu.align_y, cu.extrude, cu.bevel_depth, cu.space_character = text, size, "CENTER", "CENTER", rise, 0.012, 1.12
    o = bpy.data.objects.new(text, cu)
    o.location, o.rotation_euler = loc, STAND
    o.data.materials.append(mat)
    bpy.context.collection.objects.link(o)
    return o


def slats(x0, x1, z0, z1, mat, seed=3, columns=300):
    """The curtain of a roller shutter: every slat swells out and hooks into the next with a small roll."""
    per = 56
    v = np.linspace(0, 1, per, endpoint=False)
    body = np.clip(v / 0.86, 0, 1)
    depth = np.where(v < 0.86, SWELL * np.sin(np.pi * body) ** 0.62, 0.02 + 0.30 * np.sin(np.pi * np.clip((v - 0.86) / 0.14, 0, 1)) ** 0.8)
    joint = np.maximum(P.soft(depth, 0.24, 0.02), np.where(v >= 0.86, 0.35, 0.0))
    n = int(math.ceil((z1 - z0) / PITCH))
    z = np.concatenate([(z0 + (i + v) * PITCH) for i in range(n)])
    d, j = np.tile(depth, n), np.tile(joint, n)
    x = np.linspace(x0, x1, columns)
    rnd = np.random.default_rng(seed)
    push = np.zeros((len(z), columns))
    for i in range(n):  # no slat is perfectly straight, and some have been kicked
        rows = slice(i * per, (i + 1) * per)
        wave = sum(rnd.uniform(-1, 1) * np.sin(x / rnd.uniform(5, 17) + rnd.uniform(0, 6)) for _ in range(4)) * 0.022
        push[rows] = wave[None, :] * np.sin(np.pi * v)[:, None]
    for _ in range(int((x1 - x0) * (z1 - z0) / 420)):
        cx, cz, w, h, k = rnd.uniform(x0, x1), rnd.uniform(z0, z1), rnd.uniform(1.6, 5.5), rnd.uniform(0.9, 2.2), rnd.uniform(0.05, 0.20)
        push -= k * np.exp(-((x[None, :] - cx) / w) ** 2 - ((z[:, None] - cz) / h) ** 2)
    V = np.stack([np.broadcast_to(x, push.shape), -(d[:, None] + push * (d[:, None] / SWELL)), np.broadcast_to(z[:, None], push.shape)], -1)
    crest = np.where(np.tile(v, n) < 0.86, d / SWELL, 0.0)
    own = np.repeat(rnd.uniform(0, 1, n), per)
    return P.grid("slats", V.transpose(1, 0, 2), mat, around=False, crest=np.broadcast_to(crest, (columns, len(z))), joint=np.broadcast_to(j, (columns, len(z))), own=np.broadcast_to(own, (columns, len(z))))


# ---------------------------------------------------------------- light and camera
def scene(clear=False, exposure=0.0, turn=20):
    s = P.stage()
    s.view_settings.view_transform, s.view_settings.look = "AgX", "AgX - Medium High Contrast"
    s.view_settings.exposure = exposure
    s.render.film_transparent = clear
    w = bpy.data.worlds.new("street")
    s.world, w.use_nodes = w, True
    nt = w.node_tree
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(os.path.join(bpy.utils.resource_path("LOCAL"), "datafiles", "studiolights", "world", "interior.exr"))
    co, mp = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Rotation"].default_value = (0, 0, math.radians(turn))   # what the enamel and the metal mirror
    nt.links.new(co.outputs["Generated"], mp.inputs[0])
    nt.links.new(mp.outputs[0], env.inputs[0])
    nt.links.new(env.outputs[0], nt.nodes["Background"].inputs[0])
    nt.nodes["Background"].inputs[1].default_value = 0.62
    d = Vector((0.42, 0.95, -0.72)).normalized()   # a lamp up on the left, a little in front
    key = bpy.data.lights.new("lamp", "SUN")
    key.energy, key.angle, key.color = 3.3, math.radians(7), (1.0, 0.93, 0.82)
    o = bpy.data.objects.new("lamp", key)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)
    return s


def shoot(s, name, centre, width, size):
    cd = bpy.data.cameras.new("c")
    cd.type, cd.clip_end = "ORTHO", 400
    cd.ortho_scale = width * max(size) / size[0]
    co = bpy.data.objects.new("c", cd)
    co.location, co.rotation_euler = (centre[0], -120, centre[1]), STAND
    bpy.context.collection.objects.link(co)
    s.camera = co
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = size[0], size[1], P.SCALE
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA" if s.render.film_transparent else "RGB"
    s.render.filepath = f"{P.OUT}/{name}.png"
    if os.environ.get("CROP"):
        x0, y0, x1, y1 = map(float, os.environ["CROP"].split(","))
        s.render.use_border = s.render.use_crop_to_border = True
        s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = x0, x1, 1 - y1, 1 - y0
    bpy.ops.render.render(write_still=True)
    print("DONE", name, flush=True)


# ---------------------------------------------------------------- the shutter
def front(name, w, h, size):
    s = scene()
    paint = shutter_paint()
    foot = 6.6
    slats(-w / 2 - 1, w / 2 + 1, foot, h + PITCH, paint, columns=int(max(160, w * 4.2)))
    rail = shutter_paint("rail", P.tint(PAINT, -0.12))
    behind = plate_of("behind", box(w + 30, h + 40, 0.1), [(9, 0), (0, 0), (0, 0.2), (9, 0.2)], P.plain("behind", "#020306", 1.0), (0, 2.6, h / 2))
    behind.rotation_euler = STAND
    bar = plate_of("rail", box(w + 8, 3.9, 0.10), soft_edge(0.10, 1.05), rail, (0, 0, foot - 1.95))
    bar.rotation_euler = STAND
    lip = plate_of("lip", box(w + 8, 0.55, 0.10), soft_edge(0.08, 2.1), rail, (0, 0, foot - 3.9))
    lip.rotation_euler = STAND
    rnd = random.Random(4)
    for x in (-w / 2 + 3, w / 2 - 5.4) if w > 50 else ():   # only far out: the names of the locks stand on the rail
        dome("rivet", 0.40, 0.15, rail, (x, -1.05, foot - 1.95 + rnd.uniform(-0.05, 0.05)))
    step = plate_of("step", box(w + 8, 6.0, 0.16), soft_edge(0.16, 5.0), concrete(), (0, 0, -0.75))
    step.rotation_euler = STAND
    shoot(s, name, (0, h / 2), w, size)


# ---------------------------------------------------------------- the locks
def keyhole(mat, at, k=1.0):
    dome("keyhole", 0.30 * k, 0.03, mat, (at[0], at[1], at[2]))
    plate_of("slot", box(0.24 * k, 0.86 * k, 0.05), [(9, 0), (0, 0), (0, 0.03), (9, 0.03)], mat, (at[0], at[1], at[2] - 0.40 * k))


def brass_block(hole):
    m = metal("brass", "#d9a94f", "#7a5424", 0.24, 0.42)
    plate_of("body", box(6.3, 5.3, 0.62), soft_edge(0.34, 1.28, -1.28, more=[(0.62, 1.28), (0.67, 1.21), (0.80, 1.21), (0.85, 1.28)]), m, (0, 0, -2.65))
    words("FUTELS", 1.02, metal("worn", "#e6bd6a", "#8a6330", 0.22, 0.25), (0, -1.28, -2.25))
    words("60 mm", 0.52, metal("worn2", "#e6bd6a", "#8a6330", 0.22, 0.25), (0, -1.28, -3.42), 0.04)


def laminated(hole):
    m = metal("plates", "#aeb4bd", "#5c5f66", 0.26, 0.40, dirt="#0c0d10", grain=(0.8, 26.0, 1.0))
    core = P.plain("core", "#08090b", 0.9)
    rnd = random.Random(8)
    for i in range(10):
        z = -0.46 * (i + 1)
        o = plate_of("leaf", box(6.2 + rnd.uniform(-0.03, 0.03), 2.56, 0.78), soft_edge(0.085, 0.405, n=5), m, (rnd.uniform(-0.03, 0.03), rnd.uniform(-0.02, 0.02), z), (0, 0, rnd.uniform(-0.007, 0.007)))
        o.data.update()
    plate_of("core", box(5.9, 2.2, 0.7), [(9, 0), (0, 0), (0, 4.6), (9, 4.6)], core, (0, 0, -4.7), (0, 0, 0))
    foot = P.Shader("rubber")
    foot = foot.done(foot.skin("#15171b", 0.55, foot.bump(foot.noise(6, 4), 0.01)))
    plate_of("foot", box(6.36, 2.66, 0.82), soft_edge(0.16, 0.92), foot, (0, 0, -5.52), (0, 0, 0))


def round_iron(hole):
    def shield(k):
        r = max(0.55 - k, 0.002)
        top = [(3.15 - k - r + r * math.cos(t), -k - r + r * math.sin(t)) for t in np.linspace(0, math.pi / 2, 10)]
        left = [(-x, z) for x, z in top[::-1]]
        low = [(-(3.15 - k) * math.cos(t), -2.55 - (3.35 - k) * math.sin(t) ** 0.94) for t in np.linspace(0, math.pi, 60)]
        return np.array(top + left + low)
    m = iron()
    plate_of("body", shield, soft_edge(0.36, 1.02, -1.02, more=[(0.52, 1.02), (0.60, 0.90), (0.75, 0.90)]), m, (0, 0, 0))
    br = metal("scutcheon", "#cf9f49", "#6b4820", 0.28, 0.5)
    plate_of("scutcheon", box(1.55, 2.45, 0.72), soft_edge(0.07, 0.17), br, (0, -0.90, -2.95))
    keyhole(hole, (0, -1.075, -2.72), 1.05)
    for x, z in ((-2.35, -0.85), (2.35, -0.85), (-1.95, -4.15), (1.95, -4.15)):
        dome("pin", 0.30, 0.17, br, (x, -0.90, z))
    words("7 LEVERS", 0.62, m, (0, -0.90, -0.98), 0.07)


def round_brass(hole):
    m = metal("old brass", "#c08e47", "#5b3f22", 0.31, 0.62, ring=True)
    plate_of("body", box(5.5, 5.0, 1.55), soft_edge(0.85, 1.35, -1.35, 10), m, (0, 0, -2.5))
    keyhole(hole, (0, -1.355, -2.28), 0.95)


def dark_iron(hole):
    m = charcoal()
    plate_of("body", box(6.1, 5.5, 0.50), soft_edge(0.26, 1.10, -1.10, more=[(0.50, 1.10), (0.62, 1.00), (0.72, 1.00)]), m, (0, 0, -2.75))
    core = metal("core", "#c79a4a", "#6b4c24", 0.26, 0.4)
    ring = np.column_stack([np.cos(np.linspace(0, P.TAU, 64, endpoint=False)), np.sin(np.linspace(0, P.TAU, 64, endpoint=False))]) * 1.02
    plate_of("core", ring, soft_edge(0.09, 0.20), core, (0, -1.0, -2.85))
    plate_of("slot", box(0.17, 1.05, 0.04), [(9, 0), (0, 0), (0, 0.02), (9, 0.02)], hole, (0, -1.205, -2.85))


# half the way between the legs, the bar's radius, how much of it shows when shut
LOCKS = [(brass_block, 1.86, 0.47, 3.05), (laminated, 1.88, 0.47, 2.95), (round_iron, 1.85, 0.46, 3.0), (round_brass, 1.52, 0.42, 3.15), (dark_iron, 1.84, 0.46, 2.9)]
# how far the body has dropped off its bar, how far it has turned on its long leg, how crooked it hangs
STATES = {"shut": (0.0, 0.0, 0.0), "loose": (1.42, 0.0, 4.0), "open": (1.95, 40.0, 10.5)}


def fixture():
    """What a lock hangs from: an iron plate riveted to the shutter, and its ring."""
    back = slats(-14, 14, -5 * PITCH, 4 * PITCH, P.plain("wall", PAINT, 0.6), columns=60)
    back.is_shadow_catcher = True
    hp = hasp_paint()
    iron_plate = [plate_of("hasp", box(3.1, 5.6, 0.42), soft_edge(0.07, 0.30), hp, (0, -SWELL, 1.35))]
    iron_plate += [dome("rivet", 0.36, 0.22, hp, (x, -SWELL - 0.30, 3.35)) for x in (-0.82, 0.82)]
    worn = metal("ring", "#a9adb3", "#4b4643", 0.30, 0.55, dirt="#0c0b0a")
    ring = P.sweep("ring", [(0, -0.7, 0.98), (0, -1.7, 0.98), (0, -2.45, 0.92), (0, -2.93, 0.45), (0, -2.95, 0.0), (0, -2.93, -0.45), (0, -2.45, -0.92), (0, -1.7, -0.98), (0, -0.7, -0.98)],
                   [0.36] * 5, [0.36] * 5, worn, step=0.05)
    return back, iron_plate, ring


def lock(n, state, layer="lock"):
    """The page lays three pictures on top of each other, so that only the lock swings: plate, lock, ring."""
    build, half, rod, tall = LOCKS[n - 1]
    drop, turn, crooked = STATES[state]
    s = scene(True)
    back, iron_plate, ring = fixture()
    before = set(bpy.data.objects)
    hole = P.plain("hole", "#030303", 0.9)
    build(hole)
    body = [o for o in bpy.data.objects if o not in before]
    move = Matrix.Translation((half, 0, -tall - drop)) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Translation((-half, 0, 0))
    bpy.context.view_layer.update()
    for o in body:
        o.matrix_world = move @ o.matrix_world
    # the bar: a long leg that stays in the body, a short one with the notch the bolt catches
    steel = metal("steel", "#c3c8cf", "#6f7278", 0.17, 0.30, dirt="#101114") if n != 3 else metal("dark steel", "#8f9196", "#3f3a37", 0.30, 0.55, dirt="#0c0a09")
    arc = [(-half * math.cos(t), 0, -half + half * math.sin(t)) for t in np.linspace(0, math.pi, 15)]
    toe, heel = -tall - 0.92, -tall - 3.0
    path = [(-half, 0, toe), (-half, 0, toe + 0.3), (-half, 0, toe + 0.6), (-half, 0, (toe - half) / 2)] + arc + [(half, 0, (heel - half) / 2), (half, 0, heel)]
    bar = P.sweep("bar", path, [rod, rod], [rod, rod], steel, step=0.05)
    end = dome("toe", rod, 0.10, steel, (-half, 0, toe), (math.pi, 0, 0))
    cut = P.plain("cut", "#0a0a0b", 0.7)
    notch = plate_of("notch", box(0.30, 0.42, 0.05), [(9, -0.5), (0, -0.5), (0, 0.5), (9, 0.5)], cut, (-half + rod - 0.10, 0, toe + 0.52))
    hang = Matrix.Translation((0, -2.02, -0.13)) @ Matrix.Rotation(math.radians(crooked + (n * 37 % 5 - 2) * 0.45), 4, "Y")
    bpy.context.view_layer.update()
    pieces = body + [bar, end, notch]
    for o in pieces:
        o.matrix_world = hang @ o.matrix_world
    if layer == "lock":      # the plate only catches the lock's shadow; the ring only throws its own on the lock
        for o in iron_plate:
            o.is_shadow_catcher = True
        ring.visible_camera = False
    elif layer == "hasp":
        for o in pieces:
            bpy.data.objects.remove(o)
    else:                    # the ring alone, with the lock still mirrored in it
        for o in pieces + iron_plate:
            o.visible_camera = False
        back.hide_render = True
    shoot(s, layer if layer != "lock" else f"lock-{n}-{state}", (0, -3.2), 10.4, (400, 600))


# ---------------------------------------------------------------- the address plate
DISH = [(9, 0.0), (0.02, 0.0), (0.0, 0.05), (0.0, 0.30), (0.05, 0.37), (0.11, 0.405)] + [(k, 0.42 + 0.10 * (1 - math.exp(-(k - 0.18) / 0.35))) for k in np.linspace(0.18, 1.9, 30)] + [(9, 0.52)]


def plate(name="plate", w=12.0, h=4.8, size=(480, 192), grade=None):
    """`plate` is cut in nine by the page (phones); `plate-wide` is as wide as the form on a computer. With a grade it is
    the one in the report: the letter on the left, and room for the score on the right."""
    s = scene(True, turn=10 if grade else 20)
    m = enamel(w / 2, "grade", GRADES[grade], WHITE, (grade, 4.22 - w / 2, 0.0, 4.9), (0, 7.7 - w / 2), 0.4) if grade else enamel(w / 2)
    plate_of("plate", box(w - 0.4, h - 0.4, 0.62), DISH, m, (0, 0, 0), crisp=70)
    st = metal("screw", "#b9bec6", "#5d5f66", 0.28, 0.45, dirt="#0c0d10")
    dark = P.plain("slot", "#0b0b0c", 0.9)
    rnd = random.Random(3)
    for x in (0.98 - w / 2, w / 2 - 0.98):
        for z in (0.98 - h / 2, h / 2 - 0.98):
            dome("screw", 0.34, 0.17, st, (x, -0.50, z))
            o = plate_of("slot", box(0.58, 0.085, 0.02), [(9, 0), (0, 0), (0, 0.045), (9, 0.045)], dark, (x, -0.645, z))
            o.rotation_euler = (math.pi / 2, rnd.uniform(0, 3), 0)
    shoot(s, name, (0, 0), w, size)


# ---------------------------------------------------------------- the grade
WHITE = "#f3f3ec"
GRADES = {"a": "#126b3d", "b": "#126b3d", "c": "#9c5800", "d": "#a3161b", "f": "#a3161b"}


def link(at, side_on, mat, r=0.27, half=0.33, wire=0.105):
    """One link of a chain, seen from the front or from its side."""
    a = np.concatenate([np.linspace(0, math.pi, 17), np.linspace(math.pi, math.tau, 17), [0.0]])
    up = np.concatenate([np.full(17, half), np.full(17, -half), [half]])
    f = np.linspace(0, math.tau, 14, endpoint=False)[:, None]
    n = np.stack([np.cos(a), np.sin(a)], -1)
    V = np.empty((14, len(a), 3))
    V[..., 0], V[..., 1], V[..., 2] = (r + wire * np.cos(f)) * n[:, 0], (r + wire * np.cos(f)) * n[:, 1] + up, wire * np.sin(f)
    if side_on:
        V = np.stack([V[..., 2], V[..., 1], -V[..., 0]], -1)
    return P.grid("link", V, mat, at, STAND)


def sign(letter):
    """The grade, on two chains in front of the shutter. The page writes the score on the white field at its foot."""
    s = scene(True, turn=18)                                    # the room shines on its right edge only, so the colour stays deep
    w, h, away = 12.0, 13.4, -2.6                               # `away`: how far it hangs from the shutter
    slats(-16, 16, -6 * PITCH, 5 * PITCH, P.plain("wall", PAINT, 0.6), columns=60).is_shadow_catcher = True
    plate_of("sign", box(w - 0.4, h - 0.4, 0.75), DISH, enamel(w / 2, "sign", GRADES[letter], WHITE, (letter, 0.0, 1.40, 7.5), (1, -3.35), 0.4), (0, away, 0), crisp=70)
    st = metal("steel", "#b9bec6", "#5d5f66", 0.28, 0.45, dirt="#0c0d10")
    dark = P.plain("hole", "#050506", 0.9)
    for x in (-4.75, 4.75):
        top = h / 2 - 1.12
        dome("eye", 0.46, 0.09, st, (x, away - 0.50, top))
        dome("hole", 0.30, 0.02, dark, (x, away - 0.595, top))
        z = top + 0.52
        link((x, away - 0.36, z), True, st, r=0.36, half=0.42)   # through the hole and over the edge
        for i in range(12):
            z += 0.98
            link((x, away - 0.36, z), i % 2, st)
    shoot(s, f"grade-{letter}", (0, 1.25), 18.0, (720, 1000))


JOBS = {"wide": lambda: front("wide", 76.8, 44.8, (2400, 1400)), "tall": lambda: front("tall", 33.0, 77.0, (900, 2100)), "plate": plate, "plate-wide": lambda: plate("plate-wide", 41.79, 5.79, (1560, 216)), "hasp": lambda: lock(1, "shut", "hasp"), "ring": lambda: lock(1, "shut", "ring")}
for n in range(1, 6):
    for state in STATES:
        JOBS[f"lock-{n}-{state}"] = lambda n=n, state=state: lock(n, state)
for letter in GRADES:
    JOBS[f"grade-{letter}"] = lambda letter=letter: sign(letter)
    JOBS[f"rung-{letter}"] = lambda letter=letter: plate(f"rung-{letter}", 20.6, 7.4, (1030, 370), letter)
if __name__ == "__main__":
    names = P.NAMES or []
    if "locks" in names:
        names = ["hasp", "ring"] + [k for k in JOBS if k.startswith("lock-")]
    if "grades" in names:
        names = [k for k in JOBS if k.startswith(("grade-", "rung-"))]
    for key in names:
        JOBS[key]()
