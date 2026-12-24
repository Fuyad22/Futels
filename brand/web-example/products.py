"""Product pictures for the example websites on the Futels Web page (src/components/web-sample.tsx).

Everything is modelled, painted and lit here, so the pictures are ours: no stock photos, no real shop's
products. The room that shows in the glaze, tea and glass is the CC0 one that comes with Blender.
Run (Blender 4.2, one to five minutes a picture on a laptop; the six small ones at 100 %, spines.png holds the book titles):
  blender -b --factory-startup --python brand/web-example/products.py -- <out folder> [names] [scale %] [samples]
then brand/web-example/encode.py turns the PNGs into public/media/web/*.webp.
"""
import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = args[0]
NAMES = args[1].split(",") if len(args) > 1 and args[1] != "all" else None
SCALE = int(args[2]) if len(args) > 2 else 115
SAMPLES = int(args[3]) if len(args) > 3 else 90
HERE = os.path.dirname(os.path.abspath(__file__))
TAU = math.tau


def rgb(h):
    """#hex to the linear colour Blender works in."""
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def tint(h, k):
    """The colour, a bit towards white (k above 0) or black (below 0)."""
    c = [int(h[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join("%02x" % round(v + (255 - v) * k if k > 0 else v * (1 + k)) for v in c)


# ---------------------------------------------------------------- materials
class Shader:
    """A short way to write a material: each call adds one node and gives back its output."""

    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.tree = self.mat.node_tree
        self.tree.nodes.clear()
        self.pos = self.node("ShaderNodeTexCoord").outputs["Object"]

    def node(self, kind, inputs=None, **props):
        n = self.tree.nodes.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        for k, v in (inputs or {}).items():
            self.put(n.inputs[k], v)
        return n

    def put(self, socket, value):
        if isinstance(value, bpy.types.NodeSocket):
            self.tree.links.new(value, socket)
        else:
            socket.default_value = rgb(value) if isinstance(value, str) else value

    def noise(self, scale, detail=4, rough=0.55, twist=0.0, stretch=None, at=None):
        at = at or self.pos
        if stretch:
            at = self.node("ShaderNodeMapping", {"Vector": at, "Scale": stretch}).outputs[0]
        return self.node("ShaderNodeTexNoise", {"Vector": at, "Scale": scale, "Detail": detail, "Roughness": rough, "Distortion": twist}).outputs["Fac"]

    def cells(self, scale, feature="F1", at=None):
        """Scattered cells: the distance to the nearest centre and a random number per cell."""
        n = self.node("ShaderNodeTexVoronoi", {"Vector": at or self.pos, "Scale": scale}, feature=feature)
        if feature != "F1":
            return n.outputs["Distance"], None
        return n.outputs["Distance"], self.node("ShaderNodeSeparateColor", {"Color": n.outputs["Color"]}).outputs[0]

    def attr(self, name):
        return self.node("ShaderNodeAttribute", attribute_name=name).outputs["Fac"]

    def axis(self, i):
        return self.node("ShaderNodeSeparateXYZ", {"Vector": self.pos}).outputs[i]

    def calc(self, op, a, b=0.0, c=0.0):
        n = self.node("ShaderNodeMath", operation=op)
        for s, v in zip(n.inputs, (a, b, c)):
            self.put(s, v)
        return n.outputs[0]

    def ease(self, v, lo, hi, a=0.0, b=1.0):
        """v going from lo to hi becomes a to b, softly at both ends."""
        return self.node("ShaderNodeMapRange", {"Value": v, "From Min": lo, "From Max": hi, "To Min": a, "To Max": b}, interpolation_type="SMOOTHSTEP").outputs[0]

    def mix(self, fac, a, b, how="MIX"):
        n = self.node("ShaderNodeMix", data_type="RGBA", blend_type=how)
        for i, v in ((0, fac), (6, a), (7, b)):
            self.put(n.inputs[i], v)
        return n.outputs[2]

    def bump(self, height, depth, on=None):
        n = self.node("ShaderNodeBump", {"Height": height, "Distance": depth})
        if on:
            self.put(n.inputs["Normal"], on)
        return n.outputs[0]

    def skin(self, colour, rough=0.5, normal=None, **more):
        n = self.node("ShaderNodeBsdfPrincipled", {"Base Color": colour, "Roughness": rough})
        names = {"spec": "Specular IOR Level", "ior": "IOR", "coat": "Coat Weight", "coat_rough": "Coat Roughness", "sss": "Subsurface Weight",
                 "sss_radius": "Subsurface Radius", "sss_scale": "Subsurface Scale", "clear": "Transmission Weight", "sheen": "Sheen Weight", "metal": "Metallic"}
        for k, v in more.items():
            self.put(n.inputs[names[k]], v)
        if normal:
            self.put(n.inputs["Normal"], normal)
            self.put(n.inputs["Coat Normal"], normal)
        return n.outputs[0]

    def dry(self, colour, normal, shine=0.035):
        """Matt and powdery, like unglazed clay or plaster: no plastic sheen."""
        d = self.node("ShaderNodeBsdfDiffuse", {"Color": colour, "Roughness": 1.0, "Normal": normal}).outputs[0]
        s = self.node("ShaderNodeBsdfGlossy", {"Color": "#ffffff", "Roughness": 0.55, "Normal": normal}).outputs[0]
        return self.blend(shine, d, s)

    def blend(self, fac, a, b):
        n = self.node("ShaderNodeMixShader", {"Fac": fac})
        self.put(n.inputs[1], a)
        self.put(n.inputs[2], b)
        return n.outputs[0]

    def done(self, shader, volume=None):
        o = self.node("ShaderNodeOutputMaterial")
        self.put(o.inputs["Surface"], shader)
        if volume:
            self.put(o.inputs["Volume"], volume)
        return self.mat


def plain(name, colour, rough=0.6, grain=0.0, scale=140, **more):
    g = Shader(name)
    return g.done(g.skin(colour, rough, g.bump(g.noise(scale, 5), grain) if grain else None, **more))


def pottery(name, dark="#9a4726", light="#cb7446", glaze=None, spots="#5a3420", thin="#96562f", paint=None, smoke=0.0):
    """Fired clay: patchy from the kiln, sandy, darker in the finger lines. `glaze` is a second skin on top of it,
    thick where it gathered at its edge and worn thin on the lip. `paint` is a hand-painted band (see `band`)."""
    g = Shader(name)
    line, edge, lip = g.attr("groove"), g.attr("glaze"), g.attr("lip")
    patch, mid, fine = g.noise(1.25, 6, 0.55, 0.7), g.noise(8, 6, 0.62), g.noise(130, 3, 0.7)
    clay = g.mix(g.ease(patch, 0.34, 0.66), dark, light)
    clay = g.mix(g.ease(mid, 0.44, 0.66, 0, 0.45), clay, tint(light, 0.14))
    clay = g.mix(g.ease(line, 0.0, -1.0, 0, 0.20), clay, tint(dark, -0.30))
    clay = g.mix(g.ease(line, 0.1, 1.0, 0, 0.16), clay, tint(light, 0.32))
    clay = g.mix(g.ease(lip, 0.45, 1.0, 0, 0.35), clay, tint(light, 0.32))
    if smoke:
        clay = g.mix(g.ease(g.noise(0.9, 5, 0.6, 1.1, at=g.node("ShaderNodeMapping", {"Vector": g.pos, "Location": (3.1, 1.7, 0.4)}).outputs[0]), 0.52, 0.74, 0, smoke), clay, tint(dark, -0.50))
    d, r = g.cells(62)
    grit = g.calc("MULTIPLY", g.ease(d, 0.30, 0.16), g.ease(r, 0.70, 0.72))
    clay = g.mix(g.calc("MULTIPLY", grit, 0.30), clay, tint(light, 0.42))
    d2, r2 = g.cells(44)
    clay = g.mix(g.calc("MULTIPLY", g.calc("MULTIPLY", g.ease(d2, 0.24, 0.12), g.ease(r2, 0.80, 0.82)), 0.6), clay, tint(dark, -0.45))
    clay = g.mix(1.0, clay, g.mix(g.ease(fine, 0.3, 0.7), "#d9d9d9", "#ffffff"), "MULTIPLY")
    # turning marks: very fine lines around the pot, then the sand itself
    around = g.node("ShaderNodeTexNoise", {"W": g.calc("ADD", g.calc("MULTIPLY", g.axis(2), 1.0), g.calc("MULTIPLY", mid, 0.03)), "Scale": 64.0, "Detail": 3.0}, noise_dimensions="1D").outputs["Fac"]
    n = g.bump(around, 0.0035)
    n = g.bump(g.noise(30, 5, 0.6), 0.006, n)
    n = g.bump(fine, 0.0035, n)
    n = g.bump(g.calc("MULTIPLY", g.ease(d, 0.34, 0.1), g.ease(r, 0.12, 0.10)), -0.006, n)
    rough_n = n
    if paint:
        mask = paint(g)
        worn = g.calc("MULTIPLY", mask, g.ease(g.noise(26, 6, 0.7), 0.30, 0.44, 0.35, 0.93))
        clay = g.mix(worn, clay, "#f3e9da")
        rough_n = g.bump(mask, 0.006, n)
    body = g.dry(clay, rough_n)
    if not glaze:
        return g.done(body)
    uneven = g.calc("ADD", edge, g.calc("MULTIPLY", g.calc("SUBTRACT", g.noise(16, 4), 0.5), 0.030))
    clay_at_edge = g.mix(g.ease(uneven, -0.05, 0.0, 0, 0.65), clay, tint(dark, -0.30))
    body = g.dry(clay_at_edge, n)
    tone = g.mix(g.ease(g.noise(2.1, 5, 0.6, 0.8), 0.35, 0.68), glaze, g.mix(0.12, glaze, thin))
    tone = g.mix(g.ease(line, 0.0, 1.0, 0, 0.22), tone, tint(thin, 0.35))
    tone = g.mix(g.ease(uneven, 0.060, 0.004, 0, 0.72), tone, tint(thin, 0.10))
    bare = g.calc("ADD", lip, g.calc("MULTIPLY", g.calc("SUBTRACT", g.noise(13, 5), 0.5), 0.9))
    tone = g.mix(g.ease(bare, 0.42, 1.0, 0, 0.80), tone, thin)
    for scale, size, share, strong in ((15, 0.13, 0.62, 0.55), (31, 0.17, 0.70, 0.85), (58, 0.20, 0.80, 0.80)):
        d, r = g.cells(scale)
        soft = g.calc("MULTIPLY", g.ease(d, size, size * 0.25), g.ease(r, share, share + 0.02))
        tone = g.mix(g.calc("MULTIPLY", soft, strong), tone, spots)
    gn = g.bump(g.noise(7, 3), 0.010)
    gn = g.bump(g.noise(38, 3), 0.0016, gn)
    glass = g.skin(tone, g.ease(g.noise(5, 4), 0.3, 0.7, 0.20, 0.36), gn, spec=0.55, coat=0.35, coat_rough=0.09, sss=0.10, sss_radius=(0.05, 0.03, 0.02), sss_scale=1.0)
    return g.done(g.blend(g.ease(uneven, -0.003, 0.005), body, glass))


def band(rows):
    """A painted band for `pottery`: rows of ("line", height, half width) and ("dots" or "leaves", height, how many, size)."""
    def paint(g):
        s, turn = g.attr("along"), g.calc("ARCTAN2", g.axis(1), g.axis(0))
        shake = g.calc("MULTIPLY", g.calc("SUBTRACT", g.noise(3.2, 3), 0.5), 0.022)
        s = g.calc("ADD", s, shake)
        rag = g.calc("MULTIPLY", g.calc("SUBTRACT", g.noise(60, 3), 0.5), 0.010)
        total = 0.0
        for kind, at, n, *size in rows:
            up = g.calc("SUBTRACT", s, at)
            if kind == "line":
                m = g.ease(g.calc("ADD", g.calc("ABSOLUTE", up), rag), n + 0.004, n - 0.004)
            else:
                step = g.calc("MULTIPLY", turn, n / TAU)
                part = g.calc("SUBTRACT", g.calc("FRACT", step), 0.5)
                side = g.calc("MULTIPLY", part, size[1])
                if kind == "leaves":
                    odd = g.calc("SUBTRACT", g.calc("MULTIPLY", g.calc("GREATER_THAN", g.calc("FRACT", g.calc("MULTIPLY", step, 0.5)), 0.5), 2.0), 1.0)
                    along = g.calc("MULTIPLY_ADD", side, 0.6, g.calc("MULTIPLY", g.calc("MULTIPLY", up, odd), 0.8))
                    across = g.calc("MULTIPLY_ADD", side, 0.8, g.calc("MULTIPLY", g.calc("MULTIPLY", up, odd), -0.6))
                    dist = g.calc("SQRT", g.calc("ADD", g.calc("POWER", g.calc("DIVIDE", along, 2.3), 2.0), g.calc("POWER", across, 2.0)))
                else:
                    dist = g.calc("SQRT", g.calc("ADD", g.calc("POWER", side, 2.0), g.calc("POWER", up, 2.0)))
                m = g.ease(g.calc("ADD", dist, rag), size[0] + 0.005, size[0] - 0.005)
            total = g.calc("MAXIMUM", total, m)
        return total
    return paint


# ---------------------------------------------------------------- shapes
def curve(pts, steps=16):
    """A smooth line through points (Catmull-Rom)."""
    p = np.asarray(pts, float)
    p = np.vstack([p[:1], p, p[-1:]])
    t = np.linspace(0, 1, steps, endpoint=False)[:, None]
    out = [0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3)
           for a, b, c, d in zip(p[:-3], p[1:-2], p[2:-1], p[3:])]
    return np.vstack(out + [p[-1:]])


def even(p, step):
    """The same line with points at equal distances; also the distance along it."""
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    s = np.linspace(0, d[-1], max(3, int(round(d[-1] / step)) + 1))
    return np.stack([np.interp(s, d, p[:, k]) for k in range(p.shape[1])], 1), s


def soft(v, lo, hi):
    t = np.clip((v - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def grid(name, V, mat, loc=(0, 0, 0), rot=(0, 0, 0), around=True, crisp=None, **values):
    """A smooth mesh from points V[j, i] (or many separate pieces, V[k, j, i]); `around` closes it into a ring.
    `values` are numbers per point that the material can read."""
    V = np.asarray(V, float)
    V = V[None] if V.ndim == 3 else V
    K, S, N = V.shape[:3]
    k, j, i = np.meshgrid(np.arange(K), np.arange(S if around else S - 1), np.arange(N - 1), indexing="ij")
    b, a, c = k * S * N, j * N, ((j + 1) % S) * N
    f = np.stack([b + a + i, b + c + i, b + c + i + 1, b + a + i + 1], -1).reshape(-1, 4)
    me = bpy.data.meshes.new(name)
    me.vertices.add(K * S * N)
    me.vertices.foreach_set("co", V.astype("f").ravel())
    me.loops.add(f.size)
    me.loops.foreach_set("vertex_index", f.astype("i").ravel())
    me.polygons.add(len(f))
    me.polygons.foreach_set("loop_start", np.arange(0, f.size, 4, dtype="i"))
    me.polygons.foreach_set("use_smooth", np.ones(len(f), dtype=bool))
    me.update(calc_edges=True)
    if crisp:
        me.set_sharp_from_angle(angle=math.radians(crisp))
    for key, v in values.items():
        v = np.asarray(v, float)
        v = np.broadcast_to(v if v.ndim != 1 or K == 1 else v[:, None, None], (K, S, N))
        me.attributes.new(key, "FLOAT", "POINT").data.foreach_set("value", v.astype("f").ravel())
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    o.location, o.rotation_euler = loc, rot
    bpy.context.collection.objects.link(o)
    return o


def finger_lines(rnd, length, gap):
    """The lines a potter's fingers leave: never quite the same distance or depth."""
    x, y, c = np.linspace(-0.1, length + 0.1, 3000), np.zeros(3000), 0.0
    while c < length:
        w = rnd.uniform(*gap)
        y -= rnd.uniform(0.25, 1.0) * np.exp(-((x - c) / (w * 0.40)) ** 2)
        c += w
    y -= y.mean()
    return x, y / np.abs(y).max()


def wheel(name, outline, mat, loc=(0, 0, 0), wall=0.05, lip=None, lines=0.007, gap=(0.07, 0.15), uneven=0.005, seed=1, glaze=None, spout=0.0, spin=0.0, seg=320):
    """A pot thrown on the wheel, from its outside line (radius, height): hollow, with a round lip, finger lines and a
    slightly uneven form. `glaze` is dict(edge=height, wave, drips, inside) and gives the glaze real thickness."""
    rnd = random.Random(seed)
    phase = lambda: rnd.random() * TAU
    out, s = even(curve(outline), 0.012)
    L = s[-1]
    t = np.gradient(out, axis=0)
    n = np.stack([t[:, 1], -t[:, 0]], 1) / np.linalg.norm(t, axis=1)[:, None]
    lip = lip or wall
    w = np.interp(s, [0, L * 0.7, L], [wall * 1.2, wall, lip])
    inn, floor = out - n * w[:, None], wall * 1.3
    ok = (inn[:, 1] > floor) & (inn[:, 0] > 0.02)
    ok[-1] = True
    a, c = (out[-1] - inn[-1]) / 2, (out[-1] + inn[-1]) / 2
    top = [c + a * math.cos(f) + np.array([-a[1], a[0]]) * math.sin(f) for f in np.linspace(0, math.pi, 12)[1:-1]]
    r0 = out[0, 0]
    foot = np.array([(0, 0.03), (r0 - 0.07, 0.03), (r0 - 0.05, 0.0)])
    back = inn[ok][::-1]
    end = np.array([(max(back[-1, 0] - 0.03, 0.01), floor), (0, floor)])
    P = np.vstack([foot, out, top, back, end])
    along = np.r_[-0.05, -0.03, -0.01, s, [L] * len(top), s[ok][::-1], -0.02, -0.05]
    inside = np.r_[[0] * (3 + len(s)), [0.5] * len(top), [1] * (len(back) + 2)]
    g = np.gradient(P, axis=0)
    g /= np.maximum(np.linalg.norm(g, axis=1), 1e-9)[:, None]
    N = np.stack([g[:, 1], -g[:, 0]], 1)
    th = np.linspace(0, TAU, seg, endpoint=False)[:, None]
    r, z = P[None, :, 0], P[None, :, 1]
    sh = along[None] + 0.014 * np.sin(th + phase()) + 0.007 * np.sin(2 * th + phase())
    fade = soft(along, 0.02, 0.14) * soft(along, L - 0.02, L - 0.16)
    gx, gy = finger_lines(rnd, L, gap)
    hx, hy = finger_lines(rnd, L, gap)
    groove = np.where(inside > 0.7, np.interp(sh, hx, hy) * 0.8, np.interp(sh, gx, gy)) * fade * (inside != 0.5)
    move = groove * lines
    near_lip = np.exp(-np.maximum(L - along, 0) / 0.030)
    d = np.full((seg, len(P)), -1.0)
    if glaze:
        at = np.interp(glaze["edge"], out[:, 1], s)
        wave = glaze.get("wave", 0.05)
        line = at + wave * (0.62 * np.sin(th + phase()) + 0.36 * np.sin(2 * th + phase()) + 0.26 * np.sin(4 * th + phase()) + 0.14 * np.sin(9 * th + phase()))
        for _ in range(glaze.get("drips", 0)):
            q, long, wide = phase(), rnd.uniform(0.09, 0.24), rnd.uniform(0.050, 0.075)
            off = np.abs((th - q + math.pi) % TAU - math.pi) * np.interp(at, s, out[:, 0])
            line = line - long * (0.62 * (1 - soft(off, wide * 0.40, wide * 1.15)) + 0.38 * np.exp(-(off / (wide * 2.1)) ** 2))
        d = np.where(inside > 0.3, 1.0 if glaze.get("inside", True) else -1.0, (along[None] - line) * (1 if glaze.get("above", True) else -1))
        thick = np.where(d > 0, 1 - np.exp(-np.maximum(d, 0) / 0.016), 0) * (1 + 0.9 * np.exp(-((d - 0.035) / 0.032) ** 2))
        move = move * (1 - 0.35 * (d > 0)) + 0.013 * thick * (1 - 0.8 * near_lip)
    R = r + N[None, :, 0] * move
    Z = z + N[None, :, 1] * move
    R = R * (1 + uneven * (np.sin(2 * th + phase() + 0.8 * z) + 0.55 * np.sin(3 * th + phase()) + 0.3 * np.sin(5 * th + phase() - z)))
    high = np.clip(z / out[-1, 1], 0, 1)
    Z = Z + uneven * 1.1 * np.sin(2 * th + phase()) * high ** 3
    if spout:
        q = (th - math.pi + math.pi) % TAU - math.pi
        pull = soft(high, 0.70, 1.0) ** 1.4
        R = R + spout * pull * (np.exp(-(q / 0.27) ** 2) - 0.30 * np.exp(-((np.abs(q) - 0.60) / 0.26) ** 2))
        Z = Z + spout * 0.42 * pull * np.exp(-(q / 0.30) ** 2)
    th = th + spin
    V = np.stack([R * np.cos(th), R * np.sin(th), Z], -1)
    return grid(name, V, mat, loc, groove=groove, glaze=d, lip=near_lip, along=np.where(inside > 0.3, -1.0, along))


def sweep(name, pts, width, thick, mat, loc=(0, 0, 0), sides=28, step=0.02, flat=0.0, **values):
    """A soft bar along a line of 3D points. `width` and `thick` are lists of half sizes along the way."""
    p, s = even(curve(pts), step)
    q = s / s[-1]
    w, h = (np.interp(q, np.linspace(0, 1, len(v)), v) for v in (width, thick))
    t = np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None]
    ref = np.array([0.0, 1.0, 0.0]) if abs(t[:, 1]).max() < 0.9 else np.array([1.0, 0.0, 0.0])
    side = ref - t * (t @ ref)[:, None]
    side /= np.linalg.norm(side, axis=1)[:, None]
    up = np.cross(t, side)
    f = np.linspace(0, TAU, sides, endpoint=False)[:, None]
    x, y = np.cos(f), np.sin(f) * (1 - flat * np.exp(-(np.cos(f) / 0.5) ** 2) * (np.sin(f) > 0))
    V = p[None] + (x * w)[..., None] * side[None] + (y * h)[..., None] * up[None]
    return grid(name, V, mat, loc, **values)


def leaf_mat(name="leaf", deep="#4c6533", fresh="#7f944a"):
    g = Shader(name)
    v, t, tone = g.attr("v"), g.attr("t"), g.attr("tone")
    back = g.node("ShaderNodeNewGeometry").outputs["Backfacing"]
    c = g.mix(tone, deep, fresh)
    c = g.mix(g.ease(g.noise(9, 5), 0.4, 0.7, 0, 0.35), c, "#3a5228")
    c = g.mix(g.ease(t, 0.75, 1.0, 0, 0.30), c, "#a08a45")
    wide = g.calc("ABSOLUTE", v)
    c = g.mix(g.ease(wide, 0.13, 0.02, 0, 0.75), c, "#b4bd83")
    vein = g.calc("ABSOLUTE", g.calc("SINE", g.calc("ADD", g.calc("MULTIPLY", t, 34.0), g.calc("MULTIPLY", wide, -7.0))))
    c = g.mix(g.ease(vein, 0.16, 0.0, 0, 0.28), c, "#a9b678")
    c = g.mix(g.calc("MULTIPLY", back, 0.55), c, "#9aa983")
    n = g.bump(g.ease(vein, 0.35, 0.0), -0.004)
    n = g.bump(g.noise(60, 3), 0.002, n)
    top = g.skin(c, 0.40, n, spec=0.45, coat=0.12, coat_rough=0.25)
    through = g.node("ShaderNodeBsdfTranslucent", {"Color": g.mix(0.55, c, "#b7c74a")}).outputs[0]
    return g.done(g.blend(0.34, top, through))


def leaves(places, mat, seed=1):
    """Many leaves as one mesh. Each place is (stalk point, direction, side to face, length, half width)."""
    rnd = random.Random(seed)
    U, W = 20, 9
    t, v = np.linspace(0, 1, U)[None, :], np.linspace(-1, 1, W)[:, None]
    pieces, tones = [], []
    for base, way, face, length, half in places:
        x = Vector(way).normalized()
        z = Vector(face)
        z = (z - x * z.dot(x)).normalized()
        y = z.cross(x)
        M = np.array([x, y, z])
        shape = (np.sin(np.pi * np.clip(t, 0, 1) ** 0.78) ** 0.85 * (1 - 0.18 * t) + 0.10 * (1 - soft(t, 0.05, 0.16)))
        droop, fold, bend = rnd.uniform(0.05, 0.30), rnd.uniform(0.10, 0.45), rnd.uniform(-0.14, 0.14)
        lx = t * length * (1 - 0.06 * droop) + 0 * v
        ly = v * shape * half + bend * length * t ** 2
        lz = -droop * length * t ** 2 + fold * np.abs(v) * shape * half + 0.05 * half * np.sin(9 * t + rnd.random() * 6) * v
        pieces.append(np.stack([lx, ly, lz], -1) @ M + np.array(base))
        tones.append(rnd.random())
    n = len(pieces)
    return grid("leaves", np.array(pieces), mat, around=False, v=np.broadcast_to(v[None], (n, W, U)), t=np.broadcast_to(t[None], (n, W, U)), tone=np.array(tones))


def branch(start, end, bend, count, seed, stem, size=0.50, light=(-0.6, -0.55, 0.6)):
    """A twig with leaves on both sides, turned towards the light; gives back the leaves to make."""
    rnd = random.Random(seed)
    a, b = np.array(start, float), np.array(end, float)
    mid = (a + b) / 2 + np.array(bend)
    line = lambda t: (1 - t) ** 2 * a + 2 * (1 - t) * t * mid + t * t * b
    kinks = [line(t) + np.array([rnd.uniform(-1, 1), rnd.uniform(-1, 1), 0]) * 0.018 for t in np.linspace(0, 1, 13)]
    sweep("stem", kinks, [0.021, 0.016, 0.011, 0.005], [0.021, 0.016, 0.011, 0.005], stem, sides=10)
    places = []
    for i in range(count):
        t = 0.41 + 0.59 * i / (count - 1)  # from just above the mouth of the pot
        p, d = Vector(line(t)), Vector(line(min(t + 0.02, 1.0)) - line(t - 0.02)).normalized()
        turn = i * 2.4 + rnd.uniform(-0.4, 0.4)
        side = d.orthogonal().normalized()
        side.rotate(Matrix.Rotation(turn, 3, d))
        way = d * rnd.uniform(0.45, 0.9) + side * rnd.uniform(0.7, 1.0) - Vector((0, 0, 0.18))
        if i == count - 1:
            way = d
        face = Vector(light) + Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * 0.75
        long = size * rnd.uniform(0.72, 1.12) * (1.12 - 0.42 * t)
        places.append((p, way, face, long, long * rnd.uniform(0.150, 0.195)))
    return places


def bits(name, places, mat, seed=1, rough=0.25, seg=10):
    """Small loose pieces (crumbs, seeds, bubbles) as one mesh. Each place is (point, (x, y, z) half sizes, turn)."""
    rnd = np.random.default_rng(seed)
    th, f = np.linspace(0, TAU, seg, endpoint=False)[:, None], np.linspace(0, math.pi, seg // 2 + 2)[None, :]
    ball = np.stack([np.sin(f) * np.cos(th), np.sin(f) * np.sin(th), np.broadcast_to(np.cos(f), (seg, f.shape[1]))], -1)
    pieces = []
    for at, size, turn in places:
        lump = 1 + rough * (rnd.random((seg, f.shape[1], 1)) - 0.5) * 2 * np.sin(f)[..., None]
        M = np.array(Matrix.Rotation(turn, 3, "Z") @ Matrix.Rotation(turn * 1.7 * (rough > 0.02), 3, "X"))
        pieces.append((ball * lump * np.array(size)) @ M.T + np.array(at))
    return grid(name, np.array(pieces), mat, tone=np.array([rnd.random() for _ in places]))


# ---------------------------------------------------------------- the room
def plaster(name, colour):
    """A painted, hand-smoothed wall."""
    g = Shader(name)
    cloud, trowel = g.noise(0.75, 7, 0.60, 1.4), g.noise(1.9, 9, 0.62, 0.8, (1.0, 1.0, 1.6))
    c = g.mix(1.0, colour, g.mix(g.ease(cloud, 0.30, 0.72), "#f6f3f0", "#ffffff"), "MULTIPLY")
    c = g.mix(1.0, c, g.mix(g.ease(trowel, 0.40, 0.62), "#faf8f6", "#ffffff"), "MULTIPLY")
    n = g.bump(trowel, 0.012)
    n = g.bump(g.noise(34, 6, 0.6), 0.0040, n)
    return g.done(g.dry(c, n, 0.02))


def painted_wood(name, colour, seed=0):
    """A board with old paint on it: the grain and a few knots still show, and the edges have worn bare."""
    g = Shader(name)
    at = g.node("ShaderNodeMapping", {"Vector": g.pos, "Location": (seed * 3.7, seed * 1.3, 0)}).outputs[0]
    bend = g.node("ShaderNodeCombineXYZ", {"Y": g.calc("MULTIPLY", g.calc("SUBTRACT", g.noise(0.55, 3, 0.5, at=at), 0.5), 0.55)}).outputs[0]
    at = g.node("ShaderNodeVectorMath", {0: at, 1: bend}, operation="ADD").outputs[0]
    knot, pick = g.cells(1.0, at=g.node("ShaderNodeMapping", {"Vector": at, "Scale": (0.42, 1.15, 0.01)}).outputs[0])
    knot = g.calc("MULTIPLY", g.ease(knot, 0.30, 0.0), g.ease(pick, 0.62, 0.64))
    rings = g.calc("ADD", g.calc("MULTIPLY", g.node("ShaderNodeSeparateXYZ", {"Vector": at}).outputs[1], 9.0), g.calc("MULTIPLY", knot, 5.5))
    grain = g.node("ShaderNodeTexNoise", {"Vector": g.node("ShaderNodeCombineXYZ", {"X": g.calc("MULTIPLY", g.node("ShaderNodeSeparateXYZ", {"Vector": at}).outputs[0], 0.55), "Y": rings}).outputs[0], "Scale": 1.6, "Detail": 7.0, "Roughness": 0.66}).outputs["Fac"]
    pores = g.noise(7.0, 4, 0.7, 0.0, (1.5, 22.0, 1.0), at)
    c = g.mix(1.0, colour, g.mix(g.ease(grain, 0.30, 0.70), "#c9d2cd", "#ffffff"), "MULTIPLY")
    c = g.mix(g.calc("MULTIPLY", g.ease(pores, 0.62, 0.74), 0.30), c, tint(colour, -0.55))
    c = g.mix(g.calc("MULTIPLY", g.ease(knot, 0.55, 0.95), 0.45), c, tint(colour, -0.45))
    side = g.calc("ADD", g.calc("ABSOLUTE", g.axis(1)), g.calc("MULTIPLY", g.calc("SUBTRACT", g.noise(5.0, 6, 0.7, at=at), 0.5), 0.16))
    worn = g.ease(side, 0.592, 0.604)
    c = g.mix(g.calc("MULTIPLY", worn, 0.75), c, g.mix(g.ease(grain, 0.35, 0.65), "#6d5236", "#a58560"))
    n = g.bump(grain, 0.016)
    n = g.bump(pores, 0.004, n)
    n = g.bump(worn, -0.006, n)
    return g.done(g.skin(c, g.ease(worn, 0, 1, 0.44, 0.75), n, spec=0.40))


def stage():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    c = s.cycles
    c.device, c.samples, c.use_denoising, c.denoiser = "CPU", SAMPLES, True, "OPENIMAGEDENOISE"
    c.use_adaptive_sampling, c.adaptive_threshold = True, 0.012
    c.denoising_prefilter = "ACCURATE"
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces, c.volume_bounces = 10, 4, 4, 10, 16, 0
    c.sample_clamp_indirect, c.blur_glossy = 6.0, 0.6
    c.caustics_reflective = c.caustics_refractive = False
    return s


def room(wall, day=(0.96, 0.98, 1.0), sun=7.5, sun_from=(-5.2, -3.4, 5.6), warm=(1.0, 0.84, 0.66), air=0.62, window=0.8, patch=(0.15, 1.2, 1.7), panes=True, shade=0, boards=None, soft_sun=1.5, exposure=0.32, sweep_y=3.0):
    """The set: a wall that bends into the table (or a table of `boards`), sunlight through a window, the room's own soft
    light, and `shade`: how many leaves of a tree outside throw their shadow in."""
    s = stage()
    s.view_settings.view_transform, s.view_settings.look = "AgX", "AgX - Medium High Contrast"
    s.view_settings.exposure = exposure
    w = bpy.data.worlds.new("room")
    s.world = w
    w.use_nodes = True
    nt = w.node_tree
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(os.path.join(bpy.utils.resource_path("LOCAL"), "datafiles", "studiolights", "world", "interior.exr"))
    co, mp = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Rotation"].default_value = (0, 0, math.radians(111))  # its window on our left, where the sun is
    nt.links.new(co.outputs["Generated"], mp.inputs[0])
    nt.links.new(mp.outputs[0], env.inputs[0])
    nt.links.new(env.outputs[0], nt.nodes["Background"].inputs[0])
    nt.nodes["Background"].inputs[1].default_value = air
    if boards:
        wide = 1.18
        for i in range(-4, 9):
            bpy.ops.mesh.primitive_cube_add(size=1, location=(0.6 * (i % 3), i * wide, -0.06))
            o = bpy.context.object
            o.scale = (16, wide - 0.014, 0.12)
            bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
            b = o.modifiers.new("b", "BEVEL")
            b.width, b.segments = 0.007, 2
            o.data.materials.append(painted_wood("board", boards, i + 5))
            for f in o.data.polygons:
                f.use_smooth = True
            o.matrix_world = Matrix.Rotation(math.radians(-7), 4, "Z") @ o.matrix_world
        bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -0.13))
        bpy.context.object.data.materials.append(plain("under", "#050a08", 1))
    else:
        r, y = 0.8, sweep_y
        prof = [(-9.0, 0.0), (y - r, 0.0)] + [(y - r + r * math.sin(t), r - r * math.cos(t)) for t in np.linspace(0, math.pi / 2, 24)[1:]] + [(y, 9.0)]
        V = np.array([[(x, py, pz) for py, pz in prof] for x in (-12.0, 12.0)])
        grid("wall", V, plaster("wall", wall), around=False)
    sun_l = bpy.data.lights.new("sun", "SUN")
    sun_l.energy, sun_l.angle, sun_l.color = sun, math.radians(soft_sun), warm
    lo = bpy.data.objects.new("sun", sun_l)
    bpy.context.collection.objects.link(lo)
    d = (Vector((0.2, 0.6, 0.9)) - Vector(sun_from)).normalized()
    q = d.to_track_quat("-Z", "Y")
    lo.rotation_euler = q.to_euler()
    dark = plain("dark", "#000000", 1)

    def shadow_only(o):
        for v in ("visible_camera", "visible_diffuse", "visible_glossy", "visible_transmission"):
            setattr(o, v, False)
    if panes:
        c = Vector(patch) - d * 6
        W, H, bar, big = 1.35, 1.75, 0.09, 14
        for cx, cy, sx, sy in ((0, H + big / 2, big * 2, big), (0, -H - big / 2, big * 2, big), (W + big / 2, 0, big, H * 2), (-W - big / 2, 0, big, H * 2), (0, 0, bar, H * 2), (0, 0.25, W * 2, bar)):
            bpy.ops.mesh.primitive_plane_add(size=1)
            o = bpy.context.object
            o.scale, o.rotation_euler, o.location = (sx, sy, 1), q.to_euler(), c + q.to_matrix() @ Vector((cx, cy, 0))
            o.data.materials.append(dark)
            shadow_only(o)
    if shade:
        rnd = random.Random(shade)
        c = Vector(patch) - d * 4.2
        places = []
        for i in range(shade):
            at = c + q.to_matrix() @ Vector((rnd.uniform(-0.2, 1.5), rnd.uniform(0.1, 1.7), rnd.uniform(-0.5, 0.5)))
            places.append((at, q.to_matrix() @ Vector((rnd.uniform(0.2, 1), rnd.uniform(-0.9, 0.5), 0)), -d + Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), 0)) * 0.5, rnd.uniform(0.35, 0.62), rnd.uniform(0.06, 0.10)))
        shadow_only(leaves(places, dark, shade))
    # the window itself: four panes of soft daylight that also show as a reflection
    if window:
        eye = Vector((-4.6, -4.2, 3.5))
        look = (Vector((0, 0.3, 0.8)) - eye).to_track_quat("-Z", "Y")
        for x in (-0.55, 0.55):
            for y in (-0.72, 0.72):
                a = bpy.data.lights.new("pane", "AREA")
                a.shape, a.size, a.size_y, a.energy, a.color = "RECTANGLE", 0.98, 1.32, 34 * window, day
                o = bpy.data.objects.new("pane", a)
                o.location, o.rotation_euler = eye + look.to_matrix() @ Vector((x, y, 0)), look.to_euler()
                bpy.context.collection.objects.link(o)
    return s


def shoot(s, name, size, cam, look, lens=70, fstop=None, focus=None):
    cd = bpy.data.cameras.new("c")
    cd.lens = lens
    co = bpy.data.objects.new("c", cd)
    bpy.context.collection.objects.link(co)
    co.location = cam
    co.rotation_euler = (Vector(look) - Vector(cam)).to_track_quat("-Z", "Y").to_euler()
    if fstop:
        cd.dof.use_dof, cd.dof.aperture_fstop, cd.dof.aperture_blades = True, fstop, 7
        cd.dof.focus_distance = (Vector(focus or look) - Vector(cam)).length
    s.camera = co
    s.render.resolution_x, s.render.resolution_y = size
    s.render.resolution_percentage = SCALE
    s.render.image_settings.file_format = "PNG"
    s.render.filepath = f"{OUT}/{name}.png"
    bpy.ops.render.render(write_still=True)
    print("DONE", name, flush=True)


# ---------------------------------------------------------------- outlines (radius, height)
BOTTLE = [(0.40, 0.0), (0.50, 0.10), (0.66, 0.55), (0.68, 1.00), (0.50, 1.48), (0.24, 1.86), (0.185, 2.15), (0.20, 2.38), (0.27, 2.50)]
KOLSHI = [(0.34, 0.0), (0.46, 0.06), (0.78, 0.36), (0.88, 0.72), (0.72, 1.08), (0.42, 1.24), (0.36, 1.34), (0.46, 1.44), (0.52, 1.47)]
CUP = [(0.27, 0.0), (0.33, 0.03), (0.40, 0.30), (0.44, 0.62), (0.455, 0.84)]
BOWL = [(0.30, 0.0), (0.35, 0.05), (0.62, 0.22), (0.82, 0.46), (0.90, 0.68)]
JUG = [(0.40, 0.0), (0.49, 0.06), (0.62, 0.42), (0.57, 0.88), (0.38, 1.22), (0.345, 1.42), (0.40, 1.62)]
CREAM = "#efe5d3"


def jug(loc, seed=6):
    skin = pottery("jug", paint=band([("line", 0.80, 0.010), ("leaves", 0.90, 26, 0.020, 0.135), ("line", 1.00, 0.010), ("dots", 1.07, 34, 0.013, 0.09)]))
    wheel("jug", JUG, skin, loc, seed=seed, spout=0.145, lines=0.006)
    # both ends reach into the wall, and spread out there like clay pressed on with a thumb
    sweep("handle", [(0.25, 0, 1.345), (0.37, 0, 1.40), (0.52, 0, 1.47), (0.70, 0, 1.475), (0.85, 0, 1.36), (0.915, 0, 1.14), (0.86, 0, 0.90), (0.72, 0, 0.71), (0.56, 0, 0.59)],
          [0.17, 0.135, 0.092, 0.082, 0.080, 0.078, 0.077, 0.090, 0.15], [0.120, 0.082, 0.052, 0.045, 0.043, 0.042, 0.043, 0.056, 0.095], skin, loc, flat=0.35, groove=0.0, glaze=-1.0, lip=0.0, along=-1.0)


def shop_hero():
    s = room("#ffdabf", day=(1.0, 0.94, 0.87), patch=(-0.15, 0.7, 1.55), shade=26, air=0.84, exposure=0.34)
    wheel("bottle", BOTTLE, pottery("a", paint=band([("line", 1.36, 0.010), ("dots", 1.43, 40, 0.014, 0.085), ("line", 1.50, 0.010)])), (0.42, 0.95, 0), seed=3, lines=0.0065)
    stem = plain("stem", "#6a5638", 0.75, 0.01, 60)
    up = branch((0.42, 0.95, 1.2), (-0.35, 0.80, 4.15), (0.42, 0, 0.55), 22, 4, stem) + branch((0.32, 0.95, 2.0), (1.45, 1.05, 3.72), (-0.20, -0.03, 0.05), 18, 9, stem)
    up.append(((1.30, -0.35, 0.022), (0.9, 0.35, 0.02), (0.1, -0.2, 1), 0.36, 0.058))
    leaves(up, leaf_mat(), 7)
    wheel("kolshi", KOLSHI, pottery("b", glaze=CREAM), (-0.72, 0.10, 0), seed=5, glaze=dict(edge=0.74, wave=0.045, drips=5), uneven=0.007)
    wheel("cup", CUP, pottery("c", glaze="#eee6d8"), (0.62, -0.62, 0), seed=8, glaze=dict(edge=0.34, wave=0.04, drips=2), lip=0.036)
    shoot(s, "shop", (900, 1125), (0.1, -10.4, 2.35), (0.06, 0.4, 1.72), 74, 1.6, (-0.2, -0.3, 1.0))


def item(name, wall, build, look=(0, 0, 0.62), dist=6.4, height=1.75, lens=70, size=(640, 560), **light):
    s = room(wall, **{"sun": 6.0, "air": 0.55, "exposure": -0.30, "sun_from": (-5.0, -3.6, 4.6), "panes": False, **light})
    build()
    shoot(s, name, size, (0.0, -dist, height), look, lens, 2.0, (0, -0.35, look[2]))


def shop_items():
    return {
        "shop-cup": lambda: item("shop-cup", "#ecccb6", lambda: wheel("p", CUP, pottery("c", glaze="#f0e8da"), seed=15, glaze=dict(edge=0.34, wave=0.04, drips=2), lip=0.036), (0, 0, 0.42), 3.9, 1.35, 80),
        "shop-bowl": lambda: item("shop-bowl", "#ddd3c2", lambda: wheel("p", BOWL, pottery("c", glaze="#f0e8da"), seed=2, glaze=dict(edge=0.26, wave=0.035, drips=4), lip=0.040, lines=0.008), (0, 0, 0.34), 5.6, 2.2, 80),
        "shop-jug": lambda: item("shop-jug", "#ebc0a5", lambda: jug((-0.08, 0, 0)), (0.06, 0, 0.80), 6.6, 1.7, 78),
    }


# ---------------------------------------------------------------- tea and biscuits
VHAR = [(0.235, 0.0), (0.275, 0.03), (0.325, 0.22), (0.385, 0.46), (0.440, 0.66), (0.468, 0.73)]


def liquid(name, colour, froth):
    """Milky tea: light goes a little way in, and there is a paler skin where it was poured."""
    g = Shader(name)
    f, swirl = g.attr("froth"), g.noise(2.6, 5, 0.58, 1.2)
    c = g.mix(g.ease(swirl, 0.46, 0.74, 0, 0.28), colour, froth)
    tiny, _ = g.cells(52)
    foam = g.ease(g.calc("ADD", f, g.calc("MULTIPLY", g.calc("SUBTRACT", g.noise(9, 5), 0.5), 1.1)), 0.50, 0.72)
    c = g.mix(g.calc("MULTIPLY", foam, 0.85), c, froth)
    n = g.bump(g.calc("MULTIPLY", foam, g.ease(tiny, 0.0, 0.5)), 0.007)
    n = g.bump(g.noise(2.2, 2), 0.006, n)
    return g.done(g.skin(c, g.ease(foam, 0, 1, 0.05, 0.28), n, ior=1.34, spec=0.55, sss=0.85, sss_radius=(0.10, 0.05, 0.022), sss_scale=1.0))


def bubble_mat():
    g = Shader("bubble")
    rim = g.node("ShaderNodeLayerWeight", {"Blend": 0.45}).outputs["Facing"]
    clear = g.node("ShaderNodeBsdfTransparent", {"Color": "#fff3e0"}).outputs[0]
    shine = g.node("ShaderNodeBsdfGlossy", {"Color": "#ffffff", "Roughness": 0.05}).outputs[0]
    foam = g.node("ShaderNodeBsdfDiffuse", {"Color": "#e6c295"}).outputs[0]
    return g.done(g.blend(0.06, g.blend(g.ease(rim, 0.15, 0.95, 0.22, 0.80), clear, foam), shine))


def tea_cup(loc, seed=1, colour="#b57840", level=0.60, spin=0.0):
    """A clay cup of milk tea, the throw-away kind from a tea stall."""
    rnd = random.Random(seed)
    wheel("vhar", VHAR, pottery("v%d" % seed, smoke=0.55), loc, wall=0.042, lip=0.036, lines=0.0065, gap=(0.05, 0.12), uneven=0.009, seed=seed, spin=spin)
    r = float(np.interp(level, [z for _, z in VHAR], [a for a, _ in VHAR])) - 0.030
    q = np.linspace(0, r, 60)[::-1][None, :]
    th = np.linspace(0, TAU, 160, endpoint=False)[:, None]
    z = 0.020 * np.exp(-(r - q) / 0.020) + 0 * th
    froth = np.exp(-(r - 0.02 - q) / 0.055) * (0.62 + 0.38 * np.sin(th * 1 + seed) + 0.2 * np.sin(3 * th + 2 * seed))
    grid("tea", np.stack([q * np.cos(th), q * np.sin(th), z], -1), liquid("tea%d" % seed, colour, "#dcb283"), (loc[0], loc[1], loc[2] + level), froth=froth)
    blobs = []
    for _ in range(7):
        a, near = rnd.gauss(seed * 1.3, 1.1), r - 0.035 - abs(rnd.gauss(0, 0.05))
        for _ in range(rnd.randint(3, 11)):
            s = rnd.uniform(0.005, 0.016) * (1.4 if rnd.random() < 0.10 else 1)
            x, y = near * math.cos(a) + rnd.gauss(0, 0.024), near * math.sin(a) + rnd.gauss(0, 0.024)
            if math.hypot(x, y) < r - 0.045:
                blobs.append(((x, y, 0.001), (s, s, s * 0.8), 0))
    o = bits("bubbles", blobs, bubble_mat(), seed, 0.0, 14)
    o.location = (loc[0], loc[1], loc[2] + level)


def steam(loc, size, seed, strength=0.5, cam=(0.0, -6.2, 5.1)):
    """Thin steam: a few curling threads painted on a clear sheet that faces the camera."""
    rnd = np.random.default_rng(seed)
    W, H = 256, 512
    y, x = np.mgrid[0:H, 0:W] / np.array([H, W])[:, None, None]
    waves = lambda n, fx, fy: sum(rng_ * np.sin(TAU * (kx * x + ky * y) + ph) for rng_, kx, ky, ph in zip(rnd.uniform(0.4, 1, n), rnd.uniform(-fx, fx, n), rnd.uniform(-fy, fy, n), rnd.random(n) * TAU)) / n ** 0.5
    x0, y0 = x, y
    x, y = x0 + 0.10 * y0 * waves(6, 0.8, 1.6) + 0.035 * waves(6, 2.0, 3.0), y0 + 0.05 * waves(5, 1.5, 1.5)
    thread = (1 - np.abs(np.tanh(waves(14, 3.4, 0.9)))) ** 3.2 + 0.55 * (1 - np.abs(np.tanh(waves(14, 6.0, 1.6)))) ** 4 + 0.10
    a = thread * np.exp(-((x - 0.5) / (0.13 + 0.14 * y0)) ** 2)
    x, y = x0, y0
    a *= np.clip(y / 0.14, 0, 1) ** 1.3 * np.clip((1 - y) / 0.80, 0, 1) ** 1.7 * np.clip(np.minimum(x, 1 - x) / 0.14, 0, 1)
    px = np.ones((H, W, 4), dtype="f")
    px[..., :3] = np.clip(a / a.max(), 0, 1)[..., None]
    im = bpy.data.images.new("steam", W, H, float_buffer=True)
    im.colorspace_settings.name = "Non-Color"
    im.pixels.foreach_set(px.ravel())
    g = Shader("steam")
    uv = g.node("ShaderNodeTexCoord").outputs["Generated"]
    fac = g.node("ShaderNodeTexImage", {"Vector": uv}, image=im).outputs[0]
    glow = g.node("ShaderNodeEmission", {"Color": "#fff4e4", "Strength": 0.95}).outputs[0]
    m = g.done(g.blend(g.calc("MULTIPLY", fac, strength), g.node("ShaderNodeBsdfTransparent").outputs[0], glow))
    w, h = size
    o = grid("steam", np.array([[(-w / 2, 0, 0), (-w / 2, h, 0)], [(w / 2, 0, 0), (w / 2, h, 0)]]), m, loc, around=False)
    away = Vector(cam) - Vector(loc)
    o.rotation_euler = away.to_track_quat("Z", "Y").to_euler()
    for v in ("visible_diffuse", "visible_glossy", "visible_shadow", "visible_transmission"):
        setattr(o, v, False)


def dough():
    g = Shader("dough")
    crack, toast = g.attr("crack"), g.attr("toast")
    warm = g.calc("ADD", toast, g.calc("MULTIPLY", g.calc("SUBTRACT", g.noise(5.5, 6, 0.6), 0.5), 0.9))
    c = g.mix(g.ease(warm, 0.05, 0.60), "#d59a52", "#b3712f")
    c = g.mix(g.ease(warm, 0.55, 1.15), c, "#7f441a")
    c = g.mix(g.ease(g.noise(42, 5, 0.7), 0.52, 0.74, 0, 0.45), c, "#a7692f")
    c = g.mix(g.ease(crack, 0.25, 0.95, 0, 0.80), c, "#e6bd7c")
    d, _ = g.cells(38)
    n = g.bump(g.noise(24, 7, 0.68), 0.016)
    n = g.bump(g.ease(d, 0.05, 0.45), 0.006, n)
    return g.done(g.skin(c, 0.78, n, spec=0.25, sss=0.12, sss_radius=(0.05, 0.03, 0.015), sss_scale=1.0))


def biscuit(loc, tilt=(0, 0, 0), seed=1, r=0.305, h=0.135, mat=None):
    """A bakery nankhatai: domed, cracked on top while baking, browner towards the edge, with black cumin."""
    rng = np.random.default_rng(seed)
    path, _ = even(curve([(0.0, h), (r * 0.45, h * 0.985), (r * 0.78, h * 0.86), (r * 0.97, h * 0.55), (r * 0.99, h * 0.30), (r * 0.90, 0.0)]), 0.0045)
    path = np.vstack([path, [(0, 0)]])[::-1]
    S = 260
    th = np.linspace(0, TAU, S, endpoint=False)[:, None]
    q, z = path[None, :, 0], path[None, :, 1]
    t = np.gradient(path, axis=0)
    n = np.stack([t[:, 1], -t[:, 0]], 1) / np.maximum(np.linalg.norm(t, axis=1), 1e-9)[:, None]
    x, y = q * np.cos(th), q * np.sin(th)
    wx = x + 0.022 * np.sin(y * 19 + seed) + 0.012 * np.sin(y * 53 + x * 31) + 0.007 * np.sin(x * 97 + y * 71)
    wy = y + 0.022 * np.sin(x * 21 + seed * 2) + 0.012 * np.sin(x * 47 - y * 37) + 0.007 * np.sin(y * 89 - x * 67)
    a = rng.random(11) * TAU
    c = np.sqrt(rng.random(11)) * r * 1.15
    d = np.sort(np.stack([np.hypot(wx - cx, wy - cy) for cx, cy in zip(c * np.cos(a), c * np.sin(a))]), axis=0)
    top = soft(z, h * 0.30, h * 0.72)
    crack = np.exp(-((d[1] - d[0]) / 0.0125) ** 2) * top * soft(np.sin(wx * 11 + seed) + np.sin(wy * 10 - seed), -0.9, 0.6)
    lump = 0.005 * np.sin(x * 21 + seed) * np.sin(y * 19) + 0.003 * np.sin(x * 47 - y * 31)
    out = 1 + 0.018 * np.sin(2 * th + seed) + 0.014 * np.sin(5 * th + seed * 3) + 0.008 * np.sin(11 * th)
    move = lump * top - 0.026 * crack
    R, Z = q * out + n[None, :, 0] * move, z + n[None, :, 1] * move
    toast = 0.85 * soft(q / r, 0.62, 1.0) * (1 - 0.55 * soft(z, h * 0.55, h * 0.15)) + 0.2 * (z < h * 0.06)
    o = grid("biscuit", np.stack([R * np.cos(th), R * np.sin(th), Z], -1), mat or dough(), loc, tilt, crack=crack, toast=toast + 0 * th)
    rnd, seeds = random.Random(seed), []
    for _ in range(15):
        a, b = rnd.random() * TAU, math.sqrt(rnd.random()) * r * 0.78
        zz = float(np.interp(b, [0, r * 0.45, r * 0.78], [h, h * 0.985, h * 0.86]))
        k = rnd.uniform(0.8, 1.15)
        seeds.append(((b * math.cos(a), b * math.sin(a), zz + 0.004), (0.0175 * k, 0.0105 * k, 0.0095 * k), rnd.random() * TAU))
    b = bits("cumin", seeds, plain("cumin", "#1d1712", 0.45, 0.004, 90), seed, 0.18)
    b.location, b.rotation_euler = loc, tilt
    return o


def crumbs(places, seed, mat):
    rnd = random.Random(seed)
    out = []
    for x, y, z, spread, count in places:
        for _ in range(count):
            s = rnd.uniform(0.004, 0.015) * (1.5 if rnd.random() < 0.12 else 1)
            out.append(((x + rnd.gauss(0, spread), y + rnd.gauss(0, spread), z + s * 0.5), (s, s * rnd.uniform(0.6, 1), s * rnd.uniform(0.5, 0.9)), rnd.random() * TAU))
    o = bits("crumbs", out, mat, seed, 0.45)
    return o


def plate(loc, r, seed=2, glaze="#ece3d2"):
    out = [(r * 0.50, 0.0), (r * 0.55, 0.030), (r * 0.80, 0.050), (r * 0.95, 0.095), (r, 0.145)]
    wheel("plate", out, pottery("dish", glaze=glaze), loc, wall=0.034, lip=0.030, lines=0.0035, gap=(0.05, 0.12), uneven=0.003, seed=seed, glaze=dict(edge=0.022, wave=0.004))


def cardamom(loc, turn, seed):
    """One green cardamom pod: three-sided, ridged, with its little stalk."""
    g = Shader("pod%d" % seed)
    t = g.attr("t")
    c = g.mix(g.ease(g.noise(9, 5), 0.35, 0.7), "#8b9a4c", "#b3b878")
    c = g.mix(g.ease(t, 0.12, 0.0, 0, 0.8), c, "#7a6238")
    m = g.done(g.skin(c, 0.6, g.bump(g.noise(50, 4), 0.004), spec=0.3))
    th, u = np.linspace(0, TAU, 72, endpoint=False)[:, None], np.linspace(0, 1, 60)[None, :]
    rr = 0.050 * np.sin(np.pi * u ** 0.85) ** 0.75 * (1 + 0.10 * np.cos(3 * th) + 0.055 * np.cos(21 * th)) + 0.006 * (u < 0.10)
    V = np.stack([(u - 0.5) * 0.235 + 0 * th, rr * np.cos(th), rr * np.sin(th) * 0.92], -1)
    grid("pod", V, m, (loc[0], loc[1], loc[2] + 0.046), (0.3 * seed, 0, turn), t=u + 0 * th)


def cafe_hero():
    s = room("#2a5244", sun=7.0, air=0.50, window=0.7, patch=(0.0, 0.15, 0.35), exposure=-0.08, boards="#1b4b47", shade=16)
    tea_cup((-0.52, 0.42, 0), 2)
    tea_cup((0.50, 0.95, 0), 4, "#bd8149", spin=1.0)
    plate((0.42, -0.42, 0), 0.76)
    d = dough()
    biscuit((0.17, -0.36, 0.058), seed=3, mat=d)
    biscuit((0.68, -0.58, 0.060), (0.02, 0.03, 1.1), 5, mat=d)
    biscuit((0.50, -0.30, 0.185), (0.10, -0.09, 0.6), 8, mat=d)
    crumbs([(0.42, -0.74, 0.062, 0.13, 26), (0.84, -0.30, 0.066, 0.07, 9), (0.80, -1.20, 0.0, 0.12, 6)], 3, d)
    for x, y, a, k in ((-0.80, -0.42, 0.5, 1), (-0.62, -0.56, 2.2, 2), (-0.93, -0.62, 1.3, 3)):
        cardamom((x, y, 0), a, k)
    steam((-0.50, 0.42, 0.62), (1.0, 1.75), 3, 0.27)
    steam((0.52, 0.95, 0.62), (0.95, 1.65), 9, 0.22)
    shoot(s, "cafe", (900, 1125), (0.0, -6.2, 5.1), (0.0, 0.20, 0.34), 78, 1.7, (-0.1, 0.0, 0.4))


def cafe_items():
    def biscuits():
        d = dough()
        plate((0, 0, 0), 0.76)
        biscuit((-0.25, -0.06, 0.058), seed=3, mat=d)
        biscuit((0.26, -0.12, 0.058), (0, 0, 1.0), 5, mat=d)
        biscuit((0.03, 0.04, 0.185), (0.09, -0.06, 0.6), 8, mat=d)
        crumbs([(0.02, -0.40, 0.060, 0.13, 18), (0.50, 0.10, 0.075, 0.06, 6)], 4, d)
    return {
        "cafe-milk": lambda: item("cafe-milk", "#2e5b4b", lambda: (tea_cup((0, 0, 0), 2), steam((0.02, 0.0, 0.62), (0.85, 1.1), 3, 0.25, (0, -3.7, 2.05))), (0, 0, 0.40), 3.7, 2.05, 74),
        "cafe-lemon": lambda: item("cafe-lemon", "#e6d8b8", lambda: (tea_glass((-0.02, 0, 0)), lemon((0.325, -0.01, 1.045), (math.pi / 2, 0.25, -0.22))), (0.05, 0, 0.60), 4.5, 1.45, 76),
        "cafe-biscuit": lambda: item("cafe-biscuit", "#dcbf94", biscuits, (0, 0, 0.12), 4.0, 2.5, 82),
    }


def see_through(g, solid, tint_):
    """Light passes straight through to make the soft, coloured shadow of glass."""
    lp = g.node("ShaderNodeLightPath").outputs["Is Shadow Ray"]
    return g.blend(lp, solid, g.node("ShaderNodeBsdfTransparent", {"Color": tint_}).outputs[0])


def tea_glass(loc, h=0.98):
    """A thick-bottomed tea-stall glass with flat cuts round its lower half, and clear red tea in it."""
    S = 240
    th = np.linspace(0, TAU, S, endpoint=False)[:, None]
    side = lambda z: 0.285 + 0.062 * z / h
    out = np.array([(0, 0.010), (0.20, 0.008), (0.245, 0.0), (0.275, 0.012)] + [(side(z), z) for z in np.linspace(0.035, h, 70)])
    rim = [(side(h) - 0.014 + 0.014 * math.cos(a), h + 0.014 * math.sin(a)) for a in np.linspace(0, math.pi, 10)[1:]]
    inn = [(side(z) - 0.028, z) for z in np.linspace(h - 0.01, 0.15, 60)] + [(side(0.11) - 0.055, 0.112), (0.12, 0.104), (0, 0.102)]
    P = np.vstack([out, rim, inn])
    r, z = P[None, :, 0], P[None, :, 1]
    k = np.zeros(len(P))
    k[:len(out)] = 1
    flat = np.cos(((th + 0.13) % (TAU / 10)) - TAU / 20)
    cut = k * soft(z, 0.62 * h, 0.52 * h) * soft(z, 0.02, 0.06)
    R = r * (1 - cut * (1 - math.cos(TAU / 20) / flat) * -1.0 - cut * 0.030)
    g = Shader("glass")
    clear = g.skin("#fbfefc", 0.0, ior=1.47, clear=1.0, spec=0.5)
    grid("glass", np.stack([R * np.cos(th), R * np.sin(th), z + 0 * th], -1), g.done(see_through(g, clear, "#e9f0ec")), loc)
    top = 0.765 * h
    zs = np.linspace(0.150, top, 50)
    q = np.linspace(1, 0, 26)
    rt = side(top) - 0.0255
    T = np.array([(0, 0.0995), (0.12, 0.1015), (side(0.11) - 0.052, 0.1095)] + [(side(a) - 0.0255, a) for a in zs] + [(rt * a, top - 0.012 * (1 - math.exp(-(1 - a) * rt / 0.018))) for a in q[1:]])
    r, z = T[None, :, 0], T[None, :, 1]
    g = Shader("red tea")
    clear = g.skin("#ffffff", 0.0, ior=1.33, clear=1.0, spec=0.5)
    dye = g.node("ShaderNodeVolumeAbsorption", {"Color": (0.90, 0.60, 0.05, 1), "Density": 11.0}).outputs[0]
    grid("tea", np.stack([r * np.cos(th), r * np.sin(th), z + 0 * th], -1), g.done(see_through(g, clear, "#ffffff"), dye), loc)
    rnd = random.Random(4)
    blobs = []
    for _ in range(26):
        a, near = rnd.gauss(3.6, 0.8), rt - 0.012 - abs(rnd.gauss(0, 0.02))
        s = rnd.uniform(0.005, 0.013)
        blobs.append(((near * math.cos(a), near * math.sin(a), 0), (s, s, s * 0.8), 0))
    o = bits("bubbles", blobs, bubble_mat(), 4, 0.0, 14)
    o.location = (loc[0], loc[1], loc[2] + top - 0.006)


def lemon_mat():
    g = Shader("lemon")
    x, y = g.axis(0), g.axis(1)
    r = g.calc("SQRT", g.calc("ADD", g.calc("POWER", x, 2.0), g.calc("POWER", y, 2.0)))
    turn = g.calc("ADD", g.calc("ARCTAN2", y, x), g.calc("MULTIPLY", g.calc("SUBTRACT", g.noise(7, 3), 0.5), 0.22))
    n = 9
    part = g.calc("SUBTRACT", 0.5, g.calc("ABSOLUTE", g.calc("SUBTRACT", g.calc("FRACT", g.calc("MULTIPLY", turn, n / TAU)), 0.5)))
    wall = g.calc("MULTIPLY", g.calc("MULTIPLY", part, TAU / n), r)
    drops, _ = g.cells(1.0, at=g.node("ShaderNodeCombineXYZ", {"X": g.calc("MULTIPLY", turn, 9.0), "Y": g.calc("MULTIPLY", r, 26.0)}).outputs[0])
    pulp = g.mix(g.ease(drops, 0.10, 0.60), "#eceaa2", "#bcc95a")
    c = g.mix(g.ease(wall, 0.0105, 0.0045), pulp, "#f7f8dc")
    c = g.mix(g.ease(r, 0.026, 0.016), c, "#f7f8dc")
    edge = g.calc("ADD", r, g.calc("MULTIPLY", g.calc("SUBTRACT", g.noise(11, 3), 0.5), 0.014))
    c = g.mix(g.ease(edge, 0.184, 0.190), c, "#f6f7e0")
    c = g.mix(g.ease(r, 0.208, 0.213), c, "#6f8f2b")
    face = g.ease(edge, 0.190, 0.182)
    nrm = g.bump(g.calc("MULTIPLY", g.ease(drops, 0.6, 0.0), face), 0.010)
    nrm = g.bump(g.calc("MULTIPLY", g.ease(wall, 0.012, 0.0), face), 0.008, nrm)
    nrm = g.bump(g.noise(70, 3), 0.0025, nrm)
    wet = g.skin(c, g.ease(face, 0, 1, 0.42, 0.16), nrm, spec=0.5, sss=0.25, sss_radius=(0.08, 0.06, 0.02), sss_scale=1.0)
    glow = g.node("ShaderNodeBsdfTranslucent", {"Color": g.mix(0.30, c, "#dde86a")}).outputs[0]
    return g.done(g.blend(0.38, wet, glow))


def lemon(loc, rot, r=0.222, thick=0.046):
    b = 0.010
    p = [(0, -thick / 2), (r - b, -thick / 2)] + [(r - b + b * math.cos(a), math.copysign(thick / 2 - b, a) + b * math.sin(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, 9)] + [(r - b, thick / 2), (0, thick / 2)]
    p, _ = even(np.array(p), 0.006)
    th = np.linspace(0, TAU, 200, endpoint=False)[:, None]
    w = 1 + 0.012 * np.sin(3 * th + 1) + 0.008 * np.sin(7 * th)
    grid("lemon", np.stack([p[None, :, 0] * w * np.cos(th), p[None, :, 0] * w * np.sin(th), p[None, :, 1] + 0 * th], -1), lemon_mat(), loc, rot, crisp=50)


# ---------------------------------------------------------------- the school desk
GOLD = "#e8c26a"


def cover_mat(name, colour, cloth):
    g = Shader(name)
    c = g.mix(1.0, colour, g.mix(g.ease(g.noise(3, 6, 0.6), 0.3, 0.7), "#e6e6e6", "#ffffff"), "MULTIPLY")
    if not cloth:  # smooth printed cover with a clear film
        n = g.bump(g.noise(5, 3), 0.006)
        n = g.bump(g.noise(90, 4), 0.0008, n)
        return g.done(g.skin(c, 0.36, n, spec=0.45, coat=0.25, coat_rough=0.16))
    k = TAU / 0.0135
    weave = g.calc("MULTIPLY", g.calc("SINE", g.calc("ADD", g.calc("MULTIPLY", g.axis(0), k), g.calc("MULTIPLY", g.noise(20, 3), 3.0))),
                   g.calc("SINE", g.calc("MULTIPLY", g.calc("ADD", g.axis(1), g.axis(2)), k)))
    c = g.mix(g.ease(weave, 0.2, 1.0, 0, 0.20), c, tint(colour, 0.35))
    c = g.mix(g.ease(weave, -0.2, -1.0, 0, 0.22), c, tint(colour, -0.40))
    n = g.bump(weave, 0.0020)
    n = g.bump(g.noise(120, 3), 0.0018, n)
    return g.done(g.skin(c, 0.82, n, spec=0.22, sheen=0.25))


def paper_mat():
    """The edge of a few hundred sheets, never pressed quite flat."""
    g = Shader("pages")
    z = g.calc("ADD", g.axis(2), g.calc("MULTIPLY", g.noise(1.6, 3), 0.012))
    line = lambda scale, d: g.node("ShaderNodeTexNoise", {"W": z, "Scale": scale, "Detail": d}, noise_dimensions="1D").outputs["Fac"]
    sheets, packs = line(150.0, 2.0), line(26.0, 2.0)
    c = g.mix(g.ease(sheets, 0.36, 0.62), "#cbb98f", "#f3ead4")
    c = g.mix(g.ease(packs, 0.40, 0.26, 0, 0.45), c, "#a8946a")
    n = g.bump(sheets, 0.006)
    n = g.bump(packs, 0.010, n)
    return g.done(g.skin(c, 0.9, n, spec=0.15, sss=0.1, sss_radius=(0.03, 0.02, 0.015), sss_scale=1.0))


def slab(name, loop, middle, w, mat, crisp=32, b=0.006):
    """Push a closed outline (y, z) along x, with softened ends."""
    xs = [(-w / 2, 1.0), (-w / 2, b * 1.2), (-w / 2 + b, 0.0)] + [(x, 0.0) for x in np.linspace(-w / 2 + 0.05, w / 2 - 0.05, 14)] + [(w / 2 - b, 0.0), (w / 2, b * 1.2), (w / 2, 1.0)]
    cols = []
    for x, k in xs:
        to = middle - loop
        size = np.maximum(np.linalg.norm(to, axis=1), 1e-6)[:, None]
        q = loop + (to if k == 1.0 else to / size * min(k, 1.0))
        cols.append(np.column_stack([np.full(len(q), x), q]))
    return grid(name, np.array(cols).transpose(1, 0, 2), mat, crisp=crisp)


def book(size, loc, turn, colour, cloth=True, title=None, foil="#e8c26a", seed=1):
    """A bound book lying flat: boards wrapped round a rounded spine with its two grooves, and real page edges.
    `title` is the row of spines.png stamped on the spine; without one, the page side faces us."""
    w, d, h = size
    t, over = 0.034, 0.050
    a = -d / 2
    half = [(a + 0.150, h), (a + 0.118, h - 0.001), (a + 0.092, h - 0.015), (a + 0.066, h - 0.004), (a + 0.040, h + 0.001), (a + 0.012, h - 0.010)]
    bow = 0.030 + 0.13 * h
    spine = [(a + 0.012 - bow * math.sin(f), h / 2 + (h / 2 - 0.012) * math.cos(f)) for f in np.linspace(0.35, math.pi - 0.35, 7)]
    path = curve(half + spine + [(y, h - z) for y, z in half[::-1]], 7)
    path = np.vstack([[(d / 2, h), (d / 2 - 0.02, h), (0.0, h)], path, [(0.0, 0.0), (d / 2 - 0.02, 0.0), (d / 2, 0.0)]])
    g = np.gradient(path, axis=0)
    n = np.stack([g[:, 1], -g[:, 0]], 1) / np.linalg.norm(g, axis=1)[:, None]
    n[:3], n[-3:] = (0, 1), (0, -1)
    if (n[len(n) // 2, 0]) > 0:
        n[3:-3] *= -1
    inner = path - n * t
    mid = (path + inner) / 2
    parts = [slab("cover", np.vstack([path, inner[::-1]]), np.vstack([mid, mid[::-1]]), w, cover_mat("cover%d" % seed, colour, cloth))]
    zz = np.linspace(t, h - t, 15)
    fore = d / 2 - over - 0.032 * (1 - ((zz - h / 2) / (h / 2 - t)) ** 2)
    loop = np.vstack([[(a + 0.03, h - t), (0.0, h - t)], np.column_stack([fore, zz])[::-1], [(0.0, t), (a + 0.03, t)]])
    parts.append(slab("pages", loop, np.tile([[0.0, h / 2]], (len(loop), 1)), w - 2 * over, paper_mat(), 40, 0.002))
    if title is not None:
        f = np.linspace(0.42, math.pi - 0.42, 24)
        yz = np.interp(f, np.linspace(0.35, math.pi - 0.35, 7), range(7))
        sp = curve(spine, 40)
        k = np.clip((yz * 40).astype(int), 0, len(sp) - 1)
        x = np.linspace(-w / 2 + 0.02, w / 2 - 0.02, 40)
        V = np.array([[(px, sp[i, 0] - 0.0022, sp[i, 1]) for i in k] for px in x])
        g = Shader("foil%d" % seed)
        im = bpy.data.images.load(os.path.join(HERE, "spines.png"))
        im.colorspace_settings.name = "Non-Color"
        u, v = g.attr("u"), g.attr("v")
        at = g.node("ShaderNodeCombineXYZ", {"X": u, "Y": g.calc("SUBTRACT", 1.0, g.calc("DIVIDE", g.calc("ADD", title, v), 3.0))}).outputs[0]
        ink = g.node("ShaderNodeTexImage", {"Vector": at}, image=im).outputs[0]
        ink = g.calc("MULTIPLY", ink, g.ease(g.noise(60, 4, 0.7), 0.26, 0.38, 0.55, 1.0))
        gold = g.skin(foil, 0.30, g.bump(g.noise(80, 3), 0.001), metal=0.45 if foil == GOLD else 0.0)
        o = grid("title", V, g.done(g.blend(ink, g.node("ShaderNodeBsdfTransparent").outputs[0], gold)), around=False,
                 u=np.linspace(0, 1, 40)[:, None], v=np.linspace(0, 1, 24)[None, :])
        parts.append(o)
    m = Matrix.Translation(loc) @ Matrix.Rotation(turn + (0 if title is not None else math.pi), 4, "Z")
    for o in parts:
        o.matrix_world = m


def pencil(base, top, colour, seed=1):
    """A sharpened coloured pencil: where the cone meets the six flat sides, the paint ends in waves."""
    a, b = Vector(base), Vector(top)
    L, half, slope = (b - a).length, 0.052, 0.190
    z = np.r_[np.linspace(0, L - 0.36, 4), np.linspace(L - 0.35, L - 0.004, 150), L][None, :]
    th = np.linspace(0, TAU, 180, endpoint=False)[:, None]
    hexa = np.minimum(half / np.cos(((th + math.pi / 6) % (math.pi / 3)) - math.pi / 6), half * 1.095)
    cone = np.maximum((L - z) * slope, 0.0)
    cone = np.where(cone < 0.006, cone * 0.6 + 0.0024, cone)
    cone[:, -1] = 0
    r = np.minimum(hexa, cone)
    g = Shader("pencil%d" % seed)
    cut, core = g.attr("cut"), g.attr("core")
    paint = g.skin(colour, 0.24, g.bump(g.noise(30, 3), 0.0015), spec=0.5, coat=0.6, coat_rough=0.07)
    grain = g.noise(9, 6, 0.65, 0.2, (9, 9, 0.8))
    wood = g.skin(g.mix(g.ease(grain, 0.35, 0.65), "#c08d5c", "#e6c394"), 0.75, g.bump(grain, 0.004), spec=0.25)
    lead = g.skin(tint(colour, -0.08), 0.48, g.bump(g.noise(70, 3), 0.002), spec=0.4)
    m = g.done(g.blend(g.ease(core, 0.0215, 0.0195), g.blend(g.ease(cut, -0.0006, 0.0006), paint, wood), lead))
    V = np.stack([r * np.cos(th), r * np.sin(th), z + 0 * th], -1)
    return grid("pencil", V, m, base, (b - a).to_track_quat("Z", "Y").to_euler(), crisp=24, cut=hexa - cone, core=np.broadcast_to(cone, r.shape))


def apple(loc, seed=5, turn=0.0):
    pts = [(0.0, 0.105), (0.05, 0.085), (0.12, 0.030), (0.215, 0.018), (0.335, 0.095), (0.430, 0.265), (0.468, 0.450), (0.438, 0.610), (0.335, 0.735), (0.205, 0.768), (0.110, 0.725), (0.045, 0.655), (0.0, 0.640)]
    p, _ = even(curve(pts), 0.008)
    rng = np.random.default_rng(seed)
    S = 480
    th = np.linspace(0, TAU, S, endpoint=False)[:, None]
    q, z = p[None, :, 0], p[None, :, 1]
    five = np.cos(5 * th + 0.6)
    R = q * (1 + 0.034 * five * soft(z, 0.34, 0.02) + 0.020 * five * soft(z, 0.52, 0.76) + 0.020 * np.cos(th + 1.0) + 0.010 * np.cos(2 * th))
    Z = z * (1 + 0.028 * np.cos(th + 2.2)) + 0.010 * five * soft(z, 0.66, 0.77)
    streak = sum(rng.uniform(0.4, 1) * np.cos(m * th + rng.random() * TAU + rng.uniform(-2.5, 2.5) * z) for m in rng.integers(9, 78, 34))
    streak = streak / np.abs(streak).max()
    sun_side = 0.5 + 0.5 * np.cos(th - 3.6) + 0.18 * np.cos(3 * th + 1) - 0.25 * (z - 0.4)
    g = Shader("apple")
    st, sd, up = g.attr("streak"), g.attr("side"), g.attr("up")
    red = g.mix(g.ease(st, -0.75, 0.55), "#9c1a1a", "#c62b1e")
    red = g.mix(g.ease(g.noise(3.2, 5), 0.42, 0.72, 0, 0.45), red, "#6f0f14")
    pale = g.calc("ADD", g.calc("MULTIPLY", g.calc("SUBTRACT", 1.0, sd), 0.80), g.calc("MULTIPLY", st, 0.40))
    c = g.mix(g.ease(pale, 0.62, 1.05, 0, 0.78), red, "#dc9a3c")
    c = g.mix(g.calc("MULTIPLY", g.ease(up, 0.0, 1.0), 0.85), c, "#b6a245")
    for scale, size, share, k in ((17, 0.075, 0.25, 0.70), (31, 0.085, 0.45, 0.50)):
        d_, r_ = g.cells(scale)
        c = g.mix(g.calc("MULTIPLY", g.calc("MULTIPLY", g.ease(d_, size, size * 0.45), g.ease(r_, share, share + 0.02)), k), c, "#ecc79c")
    n = g.bump(g.noise(4.5, 3), 0.010)
    n = g.bump(g.noise(46, 4), 0.0011, n)
    m = g.done(g.skin(c, g.ease(g.noise(6, 4), 0.3, 0.7, 0.22, 0.36), n, spec=0.45, coat=0.45, coat_rough=0.08, sss=0.10, sss_radius=(0.10, 0.03, 0.015), sss_scale=1.0))
    near = np.exp(-(q / 0.115) ** 2) * (z > 0.5) + 0.8 * np.exp(-(q / 0.09) ** 2) * (z < 0.2)
    grid("apple", np.stack([R * np.cos(th), R * np.sin(th), Z], -1), m, loc, (0, 0, turn), streak=streak, side=np.clip(sun_side, 0, 1.4), up=near * (0.75 + 0.25 * streak))
    bark = Shader("stalk")
    bc = bark.mix(bark.ease(bark.noise(20, 5), 0.35, 0.65), "#3f2a18", "#7a5a34")
    bm = bark.done(bark.skin(bc, 0.8, bark.bump(bark.noise(40, 5), 0.006), spec=0.25))
    x, y, z0 = loc
    sweep("stalk", [(x, y, z0 + 0.63), (x + 0.015, y + 0.005, z0 + 0.76), (x + 0.05, y + 0.01, z0 + 0.88), (x + 0.105, y + 0.015, z0 + 0.96)], [0.017, 0.013, 0.013, 0.024], [0.017, 0.013, 0.013, 0.022], bm, sides=14, step=0.01)
    leaves([((x + 0.045, y + 0.005, z0 + 0.86), (0.95, -0.25, 0.30), (-0.35, -0.75, 0.9), 0.44, 0.105)], leaf_mat("apple leaf", "#3c6428", "#5f8a38"), 4)


def school_hero():
    s = room("#b9d9f7", warm=(1.0, 0.91, 0.78), sun=7.2, air=0.74, patch=(0.35, 0.9, 1.75), exposure=0.24, shade=20)
    z = 0.0
    for i, (size, colour, turn, cloth, title, foil) in enumerate((
            ((2.15, 1.45, 0.36), "#1b4a94", 0.05, True, 0, GOLD), ((1.98, 1.36, 0.28), "#e2a62c", -0.09, False, None, ""),
            ((2.04, 1.40, 0.40), "#b93a26", 0.10, True, 1, "#f3e6cb"), ((1.74, 1.24, 0.26), "#efe7d6", -0.03, False, 2, "#23427c"))):
        book(size, (-0.22, 0.35, z), turn, colour, cloth, title, foil, i + 1)
        z += size[2] + 0.002
    white = pottery("m", "#ece6da", "#faf7f0", glaze="#1d4c9a", spots="#0f2c62", thin="#6d92c8")
    wheel("mug", [(0.29, 0.0), (0.330, 0.025), (0.345, 0.12), (0.347, 0.45), (0.350, 0.84)], white, (-0.30, 0.30, z), wall=0.042, lip=0.036, lines=0.0045, seed=2, glaze=dict(edge=0.34, wave=0.035, above=False, inside=False))
    for i, (bx, by, tx, ty, h, c) in enumerate(((-0.40, 0.36, -0.70, 0.52, 1.62, "#e0a624"), (-0.28, 0.40, -0.26, 0.66, 1.84, "#bf3423"), (-0.20, 0.26, 0.10, 0.32, 1.70, "#1f7a50"), (-0.33, 0.22, -0.46, 0.10, 1.50, "#1c4f9e"))):
        pencil((bx, by, z + 0.07), (tx, ty, z + h), c, i)
    apple((1.06, -0.62, 0), turn=0.4)
    shoot(s, "school", (900, 1125), (0.25, -10.2, 2.7), (0.10, 0.2, 1.50), 72, 1.7, (0, -0.3, 1.0))


JOBS = {"shop": shop_hero, **shop_items(), "cafe": cafe_hero, **cafe_items(), "school": school_hero}
for key, job in JOBS.items():
    if NAMES is None or key in NAMES:
        job()
