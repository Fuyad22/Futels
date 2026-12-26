"""A hundred coins in a tray: the picture on the Futels Finance page (src/components/coin-tray.tsx).

Each coin stands for one taka out of a hundred: copper goes out, steel is a cost that stays the same, gold is yours. The
coins are our own (a taka sign, a ring of beads), not a copy of any real money. One unit is 1 cm. The camera has no
perspective and every light is as far away as the sun, so all hundred places look alike: the page can turn a coin over by
showing the same place of another picture, and a phone can lay the same coins out ten by ten.
Run (Blender 4.2; at 150 % and 64 samples three to ten minutes a picture on a laptop):
  blender -b --factory-startup --python brand/finance-coins/coins.py -- <out folder> <names> [scale %] [samples]
names: copper, steel, gold (100 places, 20 by 5), wide and tall (the empty tray, 20 by 5 and 10 by 10, on its paper).
Then encode.py lays the coins out and writes public/media/finance/*.webp.
"""
import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Vector

if os.name == "nt":  # render in the background: other programs go first
    import ctypes
    ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "web-example"))
import products as P  # noqa: E402  (the materials' toolbox; reads the same arguments)

R, THICK, PITCH = 1.20, 0.20, 2.72        # a coin, and how far apart the places are
WELL, DEEP, EDGE = 1.275, 0.105, 1.15     # a place in the tray, and the tray's own edge around all of them
TALL = 1.55                               # how high the tray stands
CELL = (88, 80)                           # one place in the picture; the tilt of the camera follows from it
TILT = math.acos(CELL[1] / CELL[0])
K = CELL[0] / PITCH                       # pixels in a centimetre
PAPER = os.environ.get("PAPER", "#f0a315")
SUN, AIR, WINDOW, TURN = (float(os.environ.get(k, v)) for k, v in (("SUN", 2.6), ("AIR", 0.42), ("WINDOW", 3.4), ("TURN", 111)))
DOME = 0.026                              # how far the middle of a coin stands up
SIGN = 2.45                               # how big the taka sign is
FONT = os.path.join(HERE, "..", "..", "public", "futels-agriculture", "app", "assets", "assets", "fonts", "TiroBangla-Regular.ttf")


# ---------------------------------------------------------------- materials
def coin_metal(name, colour, tarnish, dirt, age=0.4, rough=0.22, seed=0.0):
    """A coin that has been through many hands: bright where it is rubbed, dull and dark where fingers don't reach."""
    g = P.Shader(name)
    mul, add = (lambda a, b, op=op: g.calc(op, a, b) for op in ("MULTIPLY", "ADD"))
    own = g.node("ShaderNodeObjectInfo").outputs["Random"]
    far = g.node("ShaderNodeCombineXYZ", {"X": mul(own, 61.0), "Y": mul(own, 37.0), "Z": add(mul(own, 23.0), seed)}).outputs[0]
    g.pos = g.node("ShaderNodeVectorMath", {0: g.pos, 1: far}, operation="ADD").outputs["Vector"]
    low, rim = g.attr("low"), g.attr("rim")
    cloud, mid = g.noise(0.75, 5, 0.6, 0.8), g.noise(3.2, 6, 0.66)
    old = add(mul(g.calc("SUBTRACT", own, 0.5), 0.34), cloud)                       # some coins are older than others
    c = g.mix(g.ease(old, 0.36, 0.70, 0, age), colour, tarnish)
    c = g.mix(g.ease(mid, 0.52, 0.76, 0, age * 0.55), c, P.tint(tarnish, -0.22))
    d, r = g.cells(4.5)
    c = g.mix(mul(mul(g.ease(d, 0.20, 0.07), g.ease(r, 0.84, 0.86)), 0.5), c, P.tint(tarnish, -0.5))    # spots
    ao = g.node("ShaderNodeAmbientOcclusion", {"Distance": 0.16}, samples=5).outputs["AO"]
    c = g.mix(mul(g.ease(ao, 0.92, 0.42), 0.88), c, dirt)                           # dirt stays in the corners
    c = g.mix(mul(low, 0.30), c, P.tint(tarnish, -0.1))
    c = g.mix(mul(rim, 0.55), c, P.tint(colour, 0.24))                              # and what stands out is rubbed bright
    a = g.noise(1.0, 3, 0.72, stretch=(0.9, 22.0, 1.0))
    b = g.noise(1.0, 3, 0.72, 0.15, at=g.node("ShaderNodeMapping", {"Vector": g.pos, "Rotation": (0, 0, 1.25), "Scale": (1.1, 19.0, 1.0)}).outputs[0])
    lines = add(g.ease(a, 0.60, 0.69), g.ease(b, 0.61, 0.70))
    n = g.bump(g.noise(1.3, 2, 0.5), 0.0055)
    n = g.bump(g.noise(13, 4, 0.6), 0.0009, n)
    n = g.bump(lines, -0.0022, n)
    rr = add(add(g.ease(old, 0.3, 0.72, rough - 0.03, rough + 0.17), mul(lines, 0.07)), mul(low, 0.05))
    return g.done(g.skin(c, rr, n, metal=1.0))


METALS = {
    "copper": dict(colour="#d07c50", tarnish="#6f331a", dirt="#160703", age=0.62, rough=0.16),
    "steel": dict(colour="#cfd3d8", tarnish="#8b8f96", dirt="#15171b", age=0.42, rough=0.15, seed=5.0),
    "gold": dict(colour="#ffd878", tarnish="#d3932c", dirt="#3a2006", age=0.26, rough=0.12, seed=9.0),
}


def tray_wood(light="#80502f", dark="#3f2212", line="#170b05", gloss=0.40):
    """Walnut cut from one board and oiled: growth rings along it, open pores, and the corners paler from hands."""
    g = P.Shader("tray")
    mul, add = (lambda a, b, op=op: g.calc(op, a, b) for op in ("MULTIPLY", "ADD"))
    at = g.node("ShaderNodeSeparateXYZ", {"Vector": g.pos})
    wave = add(mul(g.calc("SUBTRACT", g.noise(0.060, 2, 0.5, 0.0, (0.55, 1.5, 1.0)), 0.5), 8.0), mul(g.calc("SUBTRACT", g.noise(0.5, 3, 0.55, 0.0, (0.22, 1.0, 1.0)), 0.5), 0.55))
    across = add(add(at.outputs[1], mul(at.outputs[2], 0.6)), wave)

    def streaks(along, wide, detail, rough):
        way = g.node("ShaderNodeCombineXYZ", {"X": mul(at.outputs[0], along), "Y": mul(across, wide), "Z": mul(at.outputs[2], 0.3)}).outputs[0]
        return g.node("ShaderNodeTexNoise", {"Vector": way, "Scale": 1.0, "Detail": detail, "Roughness": rough}).outputs["Fac"]
    ring, fine, pores = streaks(0.030, 1.35, 5.0, 0.60), streaks(0.11, 7.5, 5.0, 0.70), streaks(0.85, 24.0, 3.0, 0.75)
    c = g.mix(g.ease(ring, 0.34, 0.66), dark, light)
    c = g.mix(g.ease(fine, 0.40, 0.68, 0, 0.50), c, P.tint(dark, -0.22))
    c = g.mix(g.ease(g.noise(0.11, 3, 0.6, 0.5), 0.38, 0.70, 0, 0.35), c, P.tint(light, 0.10))
    c = g.mix(g.ease(pores, 0.60, 0.70, 0, 0.75), c, line)
    ao = g.node("ShaderNodeAmbientOcclusion", {"Distance": 0.30}, samples=5).outputs["AO"]
    c = g.mix(mul(g.ease(ao, 0.85, 0.35), 0.60), c, line)
    c = g.mix(g.ease(g.attr("side"), 0.60, 1.0, 0, 0.34), c, P.tint(light, 0.26))
    n = g.bump(fine, 0.004)
    n = g.bump(g.ease(pores, 0.58, 0.70), -0.0065, n)
    return g.done(g.skin(c, add(gloss, mul(g.ease(pores, 0.55, 0.7), 0.20)), n, spec=0.5))


def paper():
    """A sheet of coloured studio paper."""
    g = P.Shader("paper")
    n = g.bump(g.noise(9, 5, 0.62), 0.004)
    return g.done(g.dry(PAPER, n, 0.015))


# ---------------------------------------------------------------- things
def ring_grid(name, rows, mat, **values):
    """A round thing from rows of (radius, height), each row one number or one for every point around."""
    seg = 440
    t = np.linspace(0, P.TAU, seg, endpoint=False)
    V = np.zeros((seg, len(rows), 3))
    for i, (r, z) in enumerate(rows):
        V[:, i] = np.column_stack([r * np.cos(t), r * np.sin(t), np.full(seg, z)])
    return P.grid(name, V, mat, **values)


def swell(r):
    """How far the face stands up at this distance from its middle."""
    return DOME * (1 - (r / (R - 0.17)) ** 2)


def coin_mesh(mat):
    """One coin as a single mesh: rim, field, ring of beads, taka sign and the grooves around its edge."""
    t = np.linspace(0, P.TAU, 440, endpoint=False)
    h, low = THICK / 2, THICK / 2 - 0.030
    a = np.linspace(0, math.pi / 2, 6)
    groove = 0.016 * (0.5 + 0.5 * np.cos(t * 110))
    e = 0.034
    side = [(R - e + e * math.sin(x), -h + e - e * math.cos(x)) for x in a] + [(R - e + e * math.cos(x), h - e + e * math.sin(x)) for x in a]
    rows = [(1e-4, -h), (R - 0.16, -h), (R - e - 0.02, -h)]
    kind = [0.0, 0.0, 0.0]
    for r, z in side:
        rows.append((r - groove * (abs(z) < h - 0.02), z))
        kind.append(1.0 if z > 0 else 0.0)
    b = 0.026
    rows += [(R - 0.055, h), (R - 0.115, h)] + [(R - 0.120 - b * math.sin(x), h - b + b * math.cos(x)) for x in a] + \
            [(R - 0.160, low), (R - 0.172, low)] + [(q, low + swell(q)) for q in np.linspace(R - 0.19, 0.02, 24)] + [(1e-4, low + DOME)]
    kind += [1.0, 1.0] + [0.85, 0.7, 0.45, 0.2, 0.05, 0.0] + [0.0] * 27
    o = ring_grid("coin", rows, mat, crisp=50)
    n = len(rows)
    lowness = np.array([1.0 if (z > 0 and np.max(r) < R - 0.15) else 0.0 for r, z in rows])
    for key, v in (("rim", np.array(kind)), ("low", lowness)):
        o.data.attributes.new(key, "FLOAT", "POINT").data.foreach_set("value", np.tile(v, 440).astype("f"))
    parts = [o]
    for i in range(52):   # the beads
        q = i / 52 * P.TAU
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.030, location=((R - 0.232) * math.cos(q), (R - 0.232) * math.sin(q), low + swell(R - 0.232)))
        s = bpy.context.object
        s.scale = (1, 1, 0.8)
        parts.append(s)
    bpy.ops.mesh.primitive_torus_add(major_radius=R - 0.33, minor_radius=0.0125, major_segments=200, minor_segments=8, location=(0, 0, low + swell(R - 0.33)))
    parts.append(bpy.context.object)
    cu = bpy.data.curves.new("sign", "FONT")
    cu.font = bpy.data.fonts.load(FONT)
    cu.body, cu.size, cu.align_x, cu.extrude, cu.bevel_depth, cu.bevel_resolution, cu.offset = "\u09f3", SIGN, "CENTER", 0.016, 0.016, 3, 0.004
    f = bpy.data.objects.new("sign", cu)
    bpy.context.collection.objects.link(f)
    bpy.context.view_layer.update()
    lo, hi = Vector(f.bound_box[0]), Vector(f.bound_box[6])
    f.location = (-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, low + DOME - 0.004)
    bpy.ops.object.select_all(action="DESELECT")
    f.select_set(True)
    bpy.context.view_layer.objects.active = f
    bpy.ops.object.convert(target="MESH")
    parts.append(bpy.context.object)
    for p in parts[1:]:
        p.data.materials.clear()
        p.data.materials.append(mat)
        p.data.attributes.new("rim", "FLOAT", "POINT").data.foreach_set("value", np.full(len(p.data.vertices), 0.9, "f"))
        p.data.attributes.new("low", "FLOAT", "POINT").data.foreach_set("value", np.zeros(len(p.data.vertices), "f"))
        for poly in p.data.polygons:
            poly.use_smooth = True
        p.data.set_sharp_from_angle(angle=math.radians(40))
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.join()
    me = o.data
    bpy.data.objects.remove(o)
    return me


def places(cols, rows):
    """The middle of every place, in the order the page counts them: down a column, then the next one (20 by 5)."""
    return [((c - (cols - 1) / 2) * PITCH, ((rows - 1) / 2 - r) * PITCH) for c in range(cols) for r in range(rows)]


def coins(metal, cols, rows, first=0, last=100):
    me = coin_mesh(coin_metal(metal, **METALS[metal]))
    rnd = random.Random({"copper": 3, "steel": 14, "gold": 25}[metal])
    for x, y in places(cols, rows)[first:last]:
        o = bpy.data.objects.new("coin", me)
        lean = Vector((rnd.gauss(0, 0.017), rnd.gauss(0, 0.017)))          # nothing lies perfectly flat
        o.location = (x + rnd.uniform(-0.045, 0.045), y + rnd.uniform(-0.045, 0.045), -DEEP + THICK / 2 + 0.012)
        o.rotation_euler = (lean.x, lean.y, rnd.gauss(0, 0.20))             # laid by hand, more or less upright
        bpy.context.collection.objects.link(o)


def tray(cols, rows):
    """The tray: a hundred square tiles, each with its own round place, and an edge around them."""
    mat = tray_wood()
    seg = 128
    t = np.linspace(0, P.TAU, seg, endpoint=False)
    c, s = np.cos(t), np.sin(t)
    k = 1 / np.maximum(np.abs(c), np.abs(s))
    f, w, u = 0.055, WELL, 0.05
    a = np.linspace(0, math.pi / 2, 7)
    prof = [(w + f + 0.035, 0.0), (w + f + 0.004, 0.0)] + [(w + f - f * math.sin(x), -f + f * math.cos(x)) for x in a]
    prof += [(w - u + u * math.cos(x), -DEEP + u - u * math.sin(x)) for x in a] + [(w - u - 0.01, -DEEP), (w - u - 0.05, -DEEP), (0.5, -DEEP), (1e-4, -DEEP)]
    tile = np.zeros((seg, len(prof) + 1, 3))
    tile[:, 0] = np.column_stack([c * k * PITCH / 2, s * k * PITCH / 2, np.zeros(seg)])
    for i, (r, z) in enumerate(prof):
        tile[:, i + 1] = np.column_stack([r * c, r * s, np.full(seg, z)])
    V = np.array([tile + np.array([x, y, 0]) for x, y in places(cols, rows)])
    P.grid("places", V, mat, crisp=60, side=np.zeros(V.shape[:3]))
    W, H, r, b = cols * PITCH + 2 * EDGE, rows * PITCH + 2 * EDGE, 1.05, 0.13

    def outline(q):   # a rounded rectangle at any distance from the edge; at EDGE it is exactly the block of places
        out = []
        rr = max(r - q, 0.0)
        for cx, cy, a0 in ((W / 2 - q - rr, H / 2 - q - rr, 0), (-W / 2 + q + rr, H / 2 - q - rr, 90), (-W / 2 + q + rr, -H / 2 + q + rr, 180), (W / 2 - q - rr, -H / 2 + q + rr, 270)):
            out += [(cx + rr * math.cos(x), cy + rr * math.sin(x)) for x in np.radians(np.linspace(a0, a0 + 90, 20))]
        return np.array(out)
    edge = [(0.0, -TALL), (0.0, -TALL + 0.02), (0.0, -b)] + [(b - b * math.cos(x), -b + b * math.sin(x)) for x in np.linspace(0, math.pi / 2, 9)] + [(b + 0.02, 0.0), (b + 0.10, 0.0), (0.7, 0.0), (EDGE, 0.0)]
    rub = np.array([0.35, 0.35, 0.55] + [0.75, 0.86, 0.93, 0.98, 1.0, 0.98, 0.93, 0.80, 0.62] + [0.40, 0.18, 0.0, 0.0])
    E = np.array([np.column_stack([outline(q), np.full(80, z)]) for q, z in edge]).transpose(1, 0, 2)
    P.grid("edge", E, mat, crisp=60, side=np.broadcast_to(rub, (80, len(edge))))


# ---------------------------------------------------------------- light and camera
def scene():
    s = P.stage()
    s.view_settings.view_transform = "Khronos PBR Neutral"     # keeps the paper's and the metals' own colours
    s.view_settings.exposure = float(os.environ.get("EXPOSURE", -0.28))
    w = bpy.data.worlds.new("room")
    s.world, w.use_nodes = w, True
    g = P.Shader.__new__(P.Shader)            # the same toolbox, for the world instead of a material
    g.mat, g.tree = w, w.node_tree
    g.tree.nodes.clear()
    way = g.node("ShaderNodeTexCoord").outputs["Generated"]
    room = g.node("ShaderNodeTexEnvironment", {"Vector": g.node("ShaderNodeMapping", {"Vector": way, "Rotation": (0, 0, math.radians(TURN))}).outputs[0]})
    room.image = bpy.data.images.load(os.path.join(bpy.utils.resource_path("LOCAL"), "datafiles", "studiolights", "world", "interior.exr"))
    dot = lambda v: g.node("ShaderNodeVectorMath", {0: way, 1: v}, operation="DOT_PRODUCT").outputs["Value"]
    ahead = dot((0, math.sin(TILT), math.cos(TILT)))                       # what a coin lying flat shows to the camera
    x = g.calc("ARCTAN2", dot((1, 0, 0)), ahead)
    y = g.calc("ARCTAN2", dot((0, math.cos(TILT), -math.sin(TILT))), ahead)
    deg = math.radians
    slant = g.calc("SUBTRACT", y, g.calc("MULTIPLY", x, 0.75))              # its edge runs right across what the coins mirror
    across = g.calc("MULTIPLY", g.ease(x, deg(-70), deg(-50)), g.ease(x, deg(40), deg(24)))
    along = g.calc("MULTIPLY", g.ease(slant, deg(-5.5), deg(6.5)), g.ease(y, deg(56), deg(38)))
    window = g.calc("MULTIPLY", g.calc("MULTIPLY", across, along), WINDOW)
    glow = g.node("ShaderNodeBackground", {"Color": "#ffffff", "Strength": window}).outputs[0]
    air = g.node("ShaderNodeBackground", {"Color": room.outputs[0], "Strength": AIR}).outputs[0]
    both = g.node("ShaderNodeAddShader", {0: glow, 1: air}).outputs[0]
    g.put(g.node("ShaderNodeOutputWorld").inputs["Surface"], both)
    d = Vector((0.62, -0.66, -0.80)).normalized()     # the sun, up on the left behind the tray
    key = bpy.data.lights.new("sun", "SUN")
    key.energy, key.angle, key.color = SUN, math.radians(3.0), (1.0, 0.975, 0.93)
    o = bpy.data.objects.new("sun", key)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)
    return s


def shoot(s, name, size, middle=(0.0, 0.0)):
    """`size` in pixels at 100 %; `middle` is the point of the tray's top (in cm) that lands in the middle of the picture."""
    cd = bpy.data.cameras.new("c")
    cd.type, cd.clip_end = "ORTHO", 400
    cd.sensor_fit = "HORIZONTAL"
    cd.ortho_scale = size[0] / K
    o = bpy.data.objects.new("c", cd)
    back = Vector((0, -math.sin(TILT), math.cos(TILT)))
    o.location = Vector((middle[0], middle[1], 0)) + back * 150
    o.rotation_euler = (TILT, 0, 0)
    bpy.context.collection.objects.link(o)
    s.camera = o
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = size[0], size[1], P.SCALE
    s.render.image_settings.file_format, s.render.image_settings.color_mode = "PNG", "RGB"
    s.render.filepath = f"{P.OUT}/{name}.png"
    if os.environ.get("CROP"):
        x0, y0, x1, y1 = map(float, os.environ["CROP"].split(","))
        s.render.use_border = s.render.use_crop_to_border = True
        s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = x0, x1, 1 - y1, 1 - y0
    bpy.ops.render.render(write_still=True)
    print("DONE", name, flush=True)


def ground(mat):
    bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -TALL))
    bpy.context.object.data.materials.append(mat)


def picture(name):
    s = scene()
    ground(paper())
    if name in METALS:
        tray(20, 5)
        coins(name, 20, 5)
        shoot(s, name, (20 * CELL[0], 5 * CELL[1]))
    else:
        cols, rows = (20, 5) if name.startswith("wide") else (10, 10)
        tray(cols, rows)
        if "-" in name:       # a test: "wide-gold" and so on, coins in their tray on the paper
            if name.endswith("mix"):
                for metal, first, last in (("copper", 0, 56), ("steel", 56, 82), ("gold", 82, 94)):
                    coins(metal, cols, rows, first, last)
            else:
                coins(name.split("-")[1], cols, rows)
        shoot(s, name, (cols * CELL[0] + 420, rows * CELL[1] + 340), (0.0, -20 * PITCH / CELL[1]))   # the places sit 20 pixels above the middle


if __name__ == "__main__":
    os.makedirs(P.OUT, exist_ok=True)
    for n in P.NAMES:
        picture(n)
