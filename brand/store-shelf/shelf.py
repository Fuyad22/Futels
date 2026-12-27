"""The shelf on the Futels Store page (src/components/pages/store.tsx): printed boxes and cards on a wooden board.

A box is as big as the app's download: its volume follows the megabytes. An app that opens in the browser
has nothing to download, so it is a card without volume. One unit is 1 cm. Every product is photographed alone, with the same
camera in the same place in front of the shelf and nothing around it but its shadow; the page puts the pictures on the board.
Run (Blender 4.2, after prints.py, with PRINTS set to the folder it wrote; then encode.py makes public/media/store/*.webp):
  blender -b --factory-startup --python brand/store-shelf/shelf.py -- <out folder> <names> [scale %] [samples]
names: board, a product (shield, agriculture, climate, education, ai, security, library, order), or a picture of a product as it
turns to the front, 1 to 8: shield@3. The still pictures are made at 200 % and 64 samples (about a minute each on a laptop,
the board four), the turning ones at 150 % and 32 samples (16 seconds each).
"""
import math
import os
import sys

import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Vector

if os.name == "nt":  # render in the background: other programs go first
    import ctypes
    ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "web-example"))
import products as P  # noqa: E402  (the materials' toolbox; reads the same arguments)

PRINTS = os.environ.get("PRINTS", P.OUT)
DEPTH, THICK = 26.0, 5.0                          # the board
CELL, PX = 100 / 3, 320                           # one place on the shelf: centimetres, and pixels at 100 %
WIDE, HIGH = 1.3, 370                             # a product's picture is 1.3 places wide (its shadow is long) and 370 pixels high
TILT, FAR = math.radians(12), 200.0               # the camera looks down a little, from two metres away
LOOK = Vector((0, 12, 7.93))
LEFT = -0.425 * CELL                              # every product starts here, right above the left edge of its words
TURN = {"shield": -24, "agriculture": -26, "climate": -21, "education": -23, "ai": -19, "security": -23, "library": -17, "order": -22}      # degrees away from the front
SUN, AIR, EXPOSURE = (float(os.environ.get(k, v)) for k, v in (("SUN", 2.45), ("AIR", 0.48), ("EXPOSURE", 0.0)))

# megabytes to download (tests/store.test.ts compares them with the files in apk/) and the colour of the sides
FACE, FRAMES = 17.0, 8                           # pointed at, a product turns this many degrees to the front, in this many pictures (encode.py, components/shelf-turn.tsx)
BOXES = {"shield": (16.4, "#27a387"), "agriculture": (59.6, "#5fb548"), "climate": (0.5, "#3e8bd2"), "education": (47.3, "#4a93ff")}
CARDS = {"ai": "#8b6cf6", "security": "#56719f", "library": "#c4523a"}
FULL = (17.0, 8.0, 24.0)                          # the biggest box: wide, deep, high


# ---------------------------------------------------------------- materials
def uv(g):
    return g.node("ShaderNodeTexCoord").outputs["UV"]


def picture_of(g, name, at=None, data=False):
    im = bpy.data.images.load(f"{PRINTS}/{name}.png", check_existing=True)
    if data:
        im.colorspace_settings.name = "Non-Color"
    return g.node("ShaderNodeTexImage", {"Vector": at or uv(g)}, image=im, interpolation="Cubic", extension="EXTEND").outputs["Color"]


def board_paper(g, colour, relief=None, rough=0.52):
    """Smooth printed card: a little uneven, with fine fibres in it."""
    colour = g.mix(1.0, colour, "#f7f7f7", "MULTIPLY")
    n = g.bump(g.noise(0.10, 2, 0.4), 0.16)
    n = g.bump(g.noise(7.5, 5, 0.65), 0.0035, n)
    if relief:
        n = g.bump(relief, 0.018, n)
        rough = g.ease(relief, 0.2, 0.8, rough, 0.36)
    return g.skin(colour, rough, n, spec=0.20)


def printed(name, face, relief=None):
    g = P.Shader(name)
    return g.done(board_paper(g, picture_of(g, face), picture_of(g, relief, data=True) if relief else None))


def coloured(name, colour, k=0.0):
    g = P.Shader(name)
    return g.done(board_paper(g, P.tint(colour, k) if k else colour))


def wood(name, light, dark, periodic=False, seed=0.0, ring=0.40, heart=(-44.0, -58.0)):
    """Solid wood: rings around a heart outside the board, so that the grain runs over its edge as it does in a real plank.
    `periodic`: the grain comes round again after one picture, so the page can lay pictures side by side."""
    g = P.Shader(name)
    mul, add, sub = (lambda a, b, op=op: g.calc(op, a, b) for op in ("MULTIPLY", "ADD", "SUBTRACT"))
    x, y, z = (g.axis(i) for i in range(3))
    if periodic:
        turn = mul(g.node("ShaderNodeSeparateXYZ", {"Vector": g.node("ShaderNodeTexCoord").outputs["Window"]}).outputs[0], P.TAU)
        c, s = g.calc("COSINE", turn), g.calc("SINE", turn)
        r = 4 * CELL / P.TAU
    else:
        c = s = None

    def grain(along, across, detail=4.0, rough=0.55, shift=0.0):
        """Noise with `along` changes per centimetre in the length of the wood and `across` over it."""
        if periodic:
            v = g.node("ShaderNodeCombineXYZ", {"X": mul(c, r * along), "Y": mul(s, r * along), "Z": mul(y, across)}).outputs[0]
        else:
            v = g.node("ShaderNodeCombineXYZ", {"X": mul(x, along), "Y": 0.0, "Z": mul(y, across)}).outputs[0]
        return g.node("ShaderNodeTexNoise", {"Vector": v, "W": add(mul(z, across), seed + shift), "Scale": 1.0, "Detail": detail, "Roughness": rough}, noise_dimensions="4D").outputs["Fac"]

    bend = mul(sub(grain(0.011, 0.035, 2, 0.4), 0.5), 9.0)
    bend = add(bend, mul(sub(grain(0.045, 0.16, 3, 0.5, 7), 0.5), 1.3))
    dy, dz = sub(y, heart[0]), sub(z, heart[1])
    far = add(g.calc("SQRT", add(mul(dy, dy), mul(dz, dz))), bend)
    year = g.calc("DIVIDE", far, ring)
    year = add(year, mul(sub(g.node("ShaderNodeTexNoise", {"W": mul(year, 0.37), "Scale": 1.0, "Detail": 2.0}, noise_dimensions="1D").outputs["Fac"], 0.5), 2.6))
    part = g.calc("FRACT", year)
    late = mul(g.ease(part, 0.30, 0.90), g.ease(part, 1.0, 0.955))                      # every year the wood gets darker, then starts light again
    fibre, streak = grain(0.16, 7.0, 5, 0.62, 3), grain(0.02, 0.75, 4, 0.6, 11)
    pore = grain(0.42, 13.0, 3, 0.6, 19)
    colour = g.mix(mul(late, 0.55), light, dark)
    colour = g.mix(g.ease(streak, 0.36, 0.70, 0, 0.42), colour, P.tint(dark, 0.10))
    colour = g.mix(g.ease(fibre, 0.40, 0.66, 0, 0.30), colour, P.tint(light, 0.22))
    pores = mul(g.ease(pore, 0.61, 0.68), add(0.25, mul(late, 0.5)))
    colour = g.mix(pores, colour, P.tint(dark, -0.45))
    n = g.bump(fibre, 0.010)
    n = g.bump(pores, -0.012, n)
    return g.done(g.skin(colour, g.ease(fibre, 0.3, 0.7, 0.50, 0.62), n, spec=0.30))


def kraft(name, inside=False):
    """Brown cardboard: fibres, specks, and the ribs that show through."""
    g = P.Shader(name)
    base = "#b98c5d" if inside else "#c79a69"
    c = g.mix(g.ease(g.noise(0.35, 5, 0.6), 0.35, 0.68), base, P.tint(base, -0.10))
    c = g.mix(g.ease(g.noise(5.0, 6, 0.7), 0.42, 0.66, 0, 0.45), c, P.tint(base, 0.20))
    d, r = g.cells(4.0)
    c = g.mix(g.calc("MULTIPLY", g.calc("MULTIPLY", g.ease(d, 0.22, 0.10), g.ease(r, 0.78, 0.80)), 0.35), c, P.tint(base, -0.42))
    ribs = g.calc("SINE", g.calc("MULTIPLY", g.node("ShaderNodeSeparateXYZ", {"Vector": uv(g)}).outputs[0], P.TAU / 0.62))
    n = g.bump(ribs, 0.012)
    n = g.bump(g.noise(6.5, 5, 0.65), 0.010, n)
    return g.done(g.skin(c, 0.80, n, spec=0.18))


def ribbed_edge(name):
    """The cut edge of cardboard: a wave between two sheets."""
    g = P.Shader(name)
    part = g.node("ShaderNodeSeparateXYZ", {"Vector": uv(g)})
    wave = g.calc("MULTIPLY_ADD", g.calc("SINE", g.calc("MULTIPLY", part.outputs[0], P.TAU / 0.62)), 0.30, 0.5)
    off = g.calc("ABSOLUTE", g.calc("SUBTRACT", part.outputs[1], wave))
    skin = g.calc("ABSOLUTE", g.calc("SUBTRACT", part.outputs[1], 0.5))
    paper = g.calc("MAXIMUM", g.ease(off, 0.24, 0.12), g.ease(skin, 0.36, 0.40))
    return g.done(g.skin(g.mix(paper, "#5d4024", "#c79a69"), 0.85, None, spec=0.15))


# ---------------------------------------------------------------- shapes
def mesh(name, verts, faces, uvs, mats, which, bevel=0.0, segments=3):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    layer = me.uv_layers.new(name="uv")
    for p in me.polygons:
        p.use_smooth = True
        p.material_index = which[p.index]
        for li, w in zip(p.loop_indices, uvs[p.index]):
            layer.data[li].uv = w
    for m in mats:
        me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit, b.harden_normals = bevel, segments, "ANGLE", math.radians(40), True
    return o


def block(name, size, mats, which=(0, 1, 1, 2, 2, 2), bevel=0.1, scale_uv=False):
    """A box standing on z = 0. Faces: front, right, left, top, back, bottom; `scale_uv` counts in centimetres instead of 0 to 1."""
    w, d, h = size
    a, b = w / 2, d / 2
    V = [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0), (-a, -b, h), (a, -b, h), (a, b, h), (-a, b, h)]
    F = [(0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7), (4, 5, 6, 7), (2, 3, 7, 6), (3, 2, 1, 0)]
    spans = [(w, h), (d, h), (d, h), (w, d), (w, h), (w, d)]
    T = [[(0, 0), (u, 0), (u, v), (0, v)] for u, v in (spans if scale_uv else [(1, 1)] * 6)]
    return mesh(name, V, F, T, mats, which, bevel)


def slab(name, w, h, r, t, mats, bevel=0.05):
    """A card with round corners, its bottom on z = 0, its front at y = -t / 2."""
    line = []
    for cx, cz, a0 in ((w / 2 - r, r, -90), (w / 2 - r, h - r, 0), (-w / 2 + r, h - r, 90), (-w / 2 + r, r, 180)):
        line += [(cx + r * math.cos(math.radians(a0 + 90 * i / 12)), cz + r * math.sin(math.radians(a0 + 90 * i / 12))) for i in range(13)]
    n = len(line)
    V = [(x, -t / 2, z) for x, z in line] + [(x, t / 2, z) for x, z in line]
    F = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    flat = [(x / w + 0.5, z / h) for x, z in line]
    T = [flat, flat[::-1]] + [[(0, 0), (0, 1), (1, 1), (1, 0)]] * n
    return mesh(name, V, F, T, mats, [0, 1] + [1] * n, bevel, 2)


def empty(name, parts, at=(0, 0, 0), turn=0.0):
    o = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(o)
    for p in parts:
        p.parent = o
    o.location, o.rotation_euler = at, (0, 0, math.radians(turn))
    return o


def carton(key, turn):
    """A folding carton: white front, coloured sides, a lid that tucks in behind the front, and a half-moon to open it with."""
    mb, colour = BOXES[key]
    k = (mb / BOXES["agriculture"][0]) ** (1 / 3)
    w, d, h = (v * k for v in FULL)
    mats = [printed("front", f"front-{key}", f"relief-front-{key}"), printed("side", f"side-{key}"), coloured("top", colour), coloured("flap", colour, -0.12)]
    body = block("box", (w, d, h), mats[:3], bevel=0.11)
    cut = block("cut", (1, 1, 1), [mats[3]], which=(0,) * 6, bevel=0)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=64, radius1=1.25 * k, radius2=1.25 * k, depth=0.30)
    bm.to_mesh(cut.data)
    bm.free()
    cut.data.materials.clear()
    cut.data.materials.append(mats[3])
    cut.rotation_euler, cut.location = (math.pi / 2, 0, 0), (0, -d / 2, h + 0.25 * k)
    cut.hide_render = True
    body.data.materials.append(mats[3])
    b = body.modifiers.new("cut", "BOOLEAN")
    b.object, b.operation, b.solver, b.material_mode = cut, "DIFFERENCE", "EXACT", "TRANSFER"
    slit = block("slit", (w - 0.30, 0.055, 0.02), [P.plain("dark", "#1c1c1c", 0.9)], which=(0,) * 6, bevel=0)      # where the lid goes in
    slit.location = (0, -d / 2 + 0.20, h - 0.012)
    return empty(key, [body, cut, slit], (0, 12.0, 0), turn)


def card(key, turn):
    colour = CARDS[key]
    w, h = 18.0, 18.5
    c = slab("card", w, h, 1.0, 0.62, [printed("face", f"card-{key}", f"relief-card-{key}"), coloured("edge", colour)])
    c.location = (0, 0, 1.0)
    foot = block("foot", (12.5, 5.4, 2.1), [wood("foot", "#8a6243", "#573a24", seed=4.0, ring=0.30)], which=(0,) * 6, bevel=0.22)
    return empty(key, [c, foot], (0, 12.0, 0), turn)


def order(_, turn):
    """The empty carton for something that does not exist yet, with somebody's drawing of it."""
    out, inn, edge = kraft("kraft"), kraft("kraft inside", True), ribbed_edge("edge")
    w, d, h, t, f = 18.0, 12.5, 12.6, 0.36, 6.1
    parts = []

    def wall(name, wide, high, loc, rot=0.0, flap=0.0):
        """A side of the box with its flap. The outside is the front of the block."""
        o = block(name, (wide, t, high), [out, edge, inn], which=(0, 1, 1, 1, 2, 1), bevel=0.02, scale_uv=True)
        for i, p in enumerate(o.data.polygons):                 # the cut edges count along their length
            if i in (1, 2, 3, 5):
                for li in p.loop_indices:
                    q = o.data.vertices[o.data.loops[li].vertex_index].co
                    o.data.uv_layers[0].data[li].uv = (q.z if i in (1, 2) else q.x, (q.y + t / 2) / t)
        if flap:
            l = wall(name + " flap", wide - 0.5, f, (0, 0, 0))
            l.parent = o
            l.matrix_local = Matrix.Translation((0, 0, high)) @ Matrix.Rotation(math.radians(flap), 4, "X") @ Matrix.Translation((0, 0, 0.06))
        o.location, o.rotation_euler = loc, (0, 0, math.radians(rot))
        return o

    parts.append(wall("front", w, h, (0, -d / 2 + t / 2, 0), 0, 118))
    parts.append(wall("back", w, h, (0, d / 2 - t / 2, 0), 180, 32))
    parts.append(wall("right", d - 2 * t, h, (w / 2 - t / 2, 0, 0), 90, 98))
    parts.append(wall("left", d - 2 * t, h, (-w / 2 + t / 2, 0, 0), -90, 84))
    parts.append(block("floor", (w - t, d - t, t), [inn], which=(0,) * 6, bevel=0, scale_uv=True))
    # the drawing leans in the box, a little bent
    n, sw, sh = 40, 14.0, 20.0
    V, T, F = [], [], []
    for j in range(n + 1):
        for i in range(n + 1):
            u, v = i / n, j / n
            bow = 0.9 * math.sin(math.pi * u) * v + 1.3 * v * v
            V.append(((u - 0.5) * sw, bow, v * sh))
            T.append((u, v))
    for j in range(n):
        for i in range(n):
            a = j * (n + 1) + i
            F.append((a, a + 1, a + n + 2, a + n + 1))
    g = P.Shader("sheet")
    paper = g.done(g.skin(g.mix(1.0, picture_of(g, "sketch"), "#f4f4f2", "MULTIPLY"), 0.72, g.bump(g.noise(5, 4), 0.006), spec=0.25))
    s = mesh("drawing", V, F, [[T[k] for k in f] for f in F], [paper], [0] * len(F))
    so = s.modifiers.new("t", "SOLIDIFY")
    so.thickness = 0.03
    s.location, s.rotation_euler = (0.6, -2.2, 1.6), (math.radians(-13), math.radians(-4), math.radians(3))
    parts.append(s)
    return empty("order", parts, (0, 12.5, 0), turn)


def shelf(catch):
    """The board and the wall behind it. `catch`: only the shadows on them show."""
    mat = P.plain("catch", "#b7a48d", 1) if catch else wood("oak", os.environ.get("LIGHT", "#d2ad80"), os.environ.get("DARK", "#a47a4e"), periodic=True)
    r, prof = 0.35, []
    for i in range(9):                                           # the front edge is a little round
        a = math.pi / 2 * i / 8
        prof.append((r - r * math.sin(a), -r + r * math.cos(a)))
    low = [(r - r * math.cos(math.pi / 2 * i / 8), -THICK + r - r * math.sin(math.pi / 2 * i / 8)) for i in range(9)]
    line = [(DEPTH, 0.0), (DEPTH / 2, 0.0)] + prof + [(0, -THICK / 2)] + low + [(DEPTH, -THICK)]
    V = np.array([[(x, y, z) for y, z in line] for x in (-400.0, 400.0)])
    b = P.grid("board", V, mat, around=False)
    wall = P.grid("wall", np.array([[(-900, DEPTH, -400), (-900, DEPTH, 500)], [(900, DEPTH, -400), (900, DEPTH, 500)]], float), P.plain("wall", "#ffffff", 1), around=False)
    b.is_shadow_catcher, wall.is_shadow_catcher = catch, True    # the wall is the white page itself: only the shade on it shows


# ---------------------------------------------------------------- light and camera
def scene():
    s = P.stage()
    s.view_settings.view_transform, s.view_settings.look = "Standard", "None"
    s.view_settings.exposure = EXPOSURE
    s.cycles.sample_clamp_indirect = 0
    w = bpy.data.worlds.new("room")
    s.world, w.use_nodes = w, True
    g = P.Shader.__new__(P.Shader)                               # the same toolbox, for the world instead of a material
    g.mat, g.tree = w, w.node_tree
    g.tree.nodes.clear()
    way = g.node("ShaderNodeTexCoord").outputs["Generated"]
    room = g.node("ShaderNodeTexEnvironment", {"Vector": way})
    room.image = bpy.data.images.load(os.path.join(bpy.utils.resource_path("LOCAL"), "datafiles", "studiolights", "world", "studio.exr"))
    grey = g.node("ShaderNodeRGBToBW", {"Color": room.outputs[0]}).outputs[0]
    glow = g.calc("ADD", g.calc("MULTIPLY", g.calc("MINIMUM", grey, 6.0), 0.35), 0.72)      # a bright white studio: even light with soft boxes in it
    g.put(g.node("ShaderNodeOutputWorld").inputs["Surface"], g.node("ShaderNodeBackground", {"Color": "#ffffff", "Strength": g.calc("MULTIPLY", glow, AIR)}).outputs[0])
    d = Vector((0.52, 0.62, -0.64)).normalized()                 # from the window: up on the left, in front of the shelf
    key = bpy.data.lights.new("sun", "SUN")
    key.energy, key.angle, key.color = SUN, math.radians(15), (1.0, 0.993, 0.982)
    o = bpy.data.objects.new("sun", key)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)
    return s


def shoot(s, name, cells):
    cd = bpy.data.cameras.new("c")
    cd.sensor_fit, cd.clip_end = "HORIZONTAL", 3000
    cd.angle = 2 * math.atan(cells * CELL / 2 / FAR)
    o = bpy.data.objects.new("c", cd)
    o.location = LOOK + Vector((0, -math.cos(TILT), math.sin(TILT))) * FAR
    o.rotation_euler = (math.pi / 2 - TILT, 0, 0)
    bpy.context.collection.objects.link(o)
    s.camera = o
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = round(cells * PX), HIGH, P.SCALE
    s.render.film_transparent = True
    s.render.image_settings.file_format, s.render.image_settings.color_mode = "PNG", "RGBA"
    s.render.filepath = f"{P.OUT}/{name}.png"
    bpy.ops.render.render(write_still=True)
    print("DONE", name, flush=True)


def to_the_left(o):
    """Moves the product until its left side, as the camera sees it, is at LEFT. Turned boxes keep the place of the still one."""
    back = Vector((0, -math.cos(TILT), math.sin(TILT)))
    eye = LOOK + back * FAR
    bpy.context.view_layer.update()
    parts = [p for p in bpy.context.scene.objects if p.type == "MESH" and not p.hide_render and p.name not in ("board", "wall")]
    for _ in range(3):
        side = min((v.x - eye.x) * FAR / (eye - v).dot(back) for p in parts for v in (p.matrix_world @ w.co for w in p.data.vertices))
        o.location.x += LEFT - side
        bpy.context.view_layer.update()


def picture(job):
    key, _, turn = job.partition("@")
    s = scene()
    shelf(catch=key != "board")
    if key == "board":
        shoot(s, "board", 4)
    else:
        o = (carton if key in BOXES else card if key in CARDS else order)(key, TURN[key])
        to_the_left(o)
        if turn:
            o.rotation_euler.z = math.radians(TURN[key] + FACE * int(turn) / FRAMES)
        shoot(s, job, WIDE)


if __name__ == "__main__":
    os.makedirs(P.OUT, exist_ok=True)
    for n in P.NAMES:
        picture(n)
