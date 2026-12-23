# Futels Home scene: a thick glass tile (like the Shield's glass) holding the Futels mark or one of nine
# product symbols, rebuilt in 3D from the real icon SVG shapes and colours.
# Animated version, a loop: the tile turns through the Futels mark and six products, opens into all nine, and closes again.
# usage: blender -b --factory-startup --python home_anim.py -- <out_dir> <frames "1-233" or "10,31"> <res %> <samples>
import bpy, bmesh, math, sys, os

args = sys.argv[sys.argv.index("--") + 1:]
OUT, FRAMES, RES, SAMPLES = args[0], args[1], int(args[2]), int(args[3])
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def lin(h):
    h = h.lstrip("#"); out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)

# icon colours: (light, mid, dark) gradients, from public/icons/products/*.svg and brand/logo-enhanced
COL = {
    "ai":          {"l": ("#D6CDFF", "#C9BCFF"), "m": ("#A086F8", "#8B6CF6"), "d": ("#6856D2", "#4B36C9")},
    "agriculture": {"l": ("#CEECB0", "#BDE596"), "m": ("#7CC269", "#5FB548"), "d": ("#509D5B", "#2F8A3C")},
    "education":   {"l": ("#C4DCFF", "#B0D0FF"), "m": ("#6BA6FF", "#4A93FF"), "d": ("#4171D2", "#1D56C9")},
    "finance":     {"l": ("#FDE6AE", "#FCDD93"), "m": ("#F4C160", "#F2B33D"), "d": ("#D89338", "#D17F12")},
    "web":         {"l": ("#FFD6C7", "#FFC8B4"), "m": ("#FF926D", "#FF7A4D"), "d": ("#DF6142", "#D9431E")},
    "security":    {"l": ("#C2CEE3", "#AEBDDA"), "m": ("#748BB0", "#56719F"), "d": ("#4A5674", "#27365A")},
    "climate":     {"l": ("#BFE0F7", "#A6D3F2"), "m": ("#5BA4E0", "#3E8BD2"), "d": ("#2F6FB4", "#1F5797")},
    "shield":      {"l": ("#A4E6D6", "#86DDC9"), "m": ("#4EB49D", "#27A387"), "d": ("#388074", "#12685A")},
    "developer":   {"l": ("#A7A7AF", "#8A8A94"), "m": ("#5D5D64", "#3A3A42"), "d": ("#38383A", "#121214"), "br": ("#F6BE55", "#D17F12")},
}
for k, v in COL.items():
    v["md"] = (v["m"][1], v["d"][1])
COL["futels"] = {"a": ("#D98B31", "#C97A22", "#B4691A"), "b": ("#EA6139", "#E1512B", "#CC4220"), "c": ("#719485", "#5C7C6E", "#4E6B5E")}

_mats = {}
# Colour calibration: what the glass and lights do to a colour, measured on straight-on test renders
# (measured_sRGB = K * colour_sRGB + R per channel); colours are pre-corrected so the render shows the icon colour.
CAL_K = tuple(map(float, os.environ.get("HG_K", "0.9827,0.9905,0.9789").split(",")))
CAL_R = tuple(map(float, os.environ.get("HG_R", "0.0520,0.0484,0.0617").split(",")))
EMIT_W = float(os.environ.get("HG_W", "0.85"))   # share of exact (self-lit) colour; the rest is lit for 3D shading

def srgb(h):
    h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
def to_lin(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def stops_of(key, shade):
    if shade == "white": return [(0, "#FFFFFF"), (1, "#FFFFFF")]
    st = COL[key][shade]
    return [(i / (len(st) - 1), c) for i, c in enumerate(st)]
def colour_at(stops, t):
    """the icon's colour at gradient position t, mixed in sRGB like a browser does"""
    t = min(1, max(0, t))
    for (o0, c0), (o1, c1) in zip(stops, stops[1:]):
        if t <= o1:
            f = 0 if o1 == o0 else (t - o0) / (o1 - o0)
            a, b = srgb(c0), srgb(c1); return tuple(a[k] + (b[k] - a[k]) * f for k in range(3))
    return srgb(stops[-1][1])

# The glass adds a thin veil of light, which shows on very dark shapes: taken off their glow again (linear RGB, measured
# with home_glass.py calib-* and measure.py). Going a little below zero is fine, the veil brings it back up.
VEIL = {"developer-md": (0.024, 0.030, 0.025), "shield-d": (0.015, 0.011, 0.006)}
VEIL.update({k: tuple(map(float, v.split(","))) for k, v in (e.split("=") for e in os.environ.get("HG_VEIL", "").split(";") if e)})

def shape_mat(name, stops, grad, veil=None):
    """grad = (a, b, c): gradient position t = a*x + b*y + c in icon (SVG) units"""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nn, ll = nt.nodes, nt.links; p = nn["Principled BSDF"]; out = nn["Material Output"]
    a, b, c = grad
    tc = nn.new("ShaderNodeTexCoord"); sep = nn.new("ShaderNodeSeparateXYZ"); ll.new(tc.outputs["Object"], sep.inputs[0])
    # object coords: X = (x - 50) * S, Z = -(y - 50) * S  ->  t = (a/S) X - (b/S) Z + 50a + 50b + c
    mx = nn.new("ShaderNodeMath"); mx.operation = "MULTIPLY_ADD"; ll.new(sep.outputs["X"], mx.inputs[0]); mx.inputs[1].default_value = a / S; mx.inputs[2].default_value = 50 * a + 50 * b + c
    mz = nn.new("ShaderNodeMath"); mz.operation = "MULTIPLY_ADD"; ll.new(sep.outputs["Z"], mz.inputs[0]); mz.inputs[1].default_value = -b / S; ll.new(mx.outputs[0], mz.inputs[2])
    ramp = nn.new("ShaderNodeValToRGB"); ll.new(mz.outputs[0], ramp.inputs["Fac"])
    els = ramp.color_ramp.elements
    N = 9
    while len(els) < N: els.new(0.5)
    for i in range(N):
        t = i / (N - 1); col = colour_at(stops, t)
        lin_c = [to_lin(min(1.0, max(0.0, (col[k] - CAL_R[k]) / CAL_K[k]))) for k in range(3)]   # correction is in sRGB
        els[i].position = t; els[i].color = (*lin_c, 1.0)
    ll.new(ramp.outputs["Color"], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = 0.35; p.inputs["Coat Weight"].default_value = 0.0
    em = nn.new("ShaderNodeEmission"); ll.new(ramp.outputs["Color"], em.inputs["Color"]); em.inputs["Strength"].default_value = 1.0
    if veil:
        sub = nn.new("ShaderNodeVectorMath"); sub.operation = "SUBTRACT"; sub.inputs[1].default_value = veil
        ll.new(ramp.outputs["Color"], sub.inputs[0]); ll.new(sub.outputs[0], em.inputs["Color"])
    mix = nn.new("ShaderNodeMixShader"); mix.inputs[0].default_value = EMIT_W
    ll.new(p.outputs[0], mix.inputs[1]); ll.new(em.outputs[0], mix.inputs[2]); ll.new(mix.outputs[0], out.inputs["Surface"])
    return m

def solve_affine(pts, ts):
    """a, b, c with a*x + b*y + c = t through three points"""
    (x1, y1), (x2, y2), (x3, y3) = pts; t1, t2, t3 = ts
    det = x1 * (y2 - y3) - y1 * (x2 - x3) + (x2 * y3 - x3 * y2)
    a = (t1 * (y2 - y3) - y1 * (t2 - t3) + (t2 * y3 - t3 * y2)) / det
    b = (x1 * (t2 - t3) - t1 * (x2 - x3) + (x2 * t3 - x3 * t2)) / det
    c = (x1 * (y2 * t3 - y3 * t2) - y1 * (x2 * t3 - x3 * t2) + t1 * (x2 * y3 - x3 * y2)) / det
    return a, b, c

def bbox_grad(local_pts, tf=None):
    """SVG gradient x1=0 y1=0 x2=1 y2=1 on the shape's own box (objectBoundingBox), then the shape's transform"""
    xs = [p[0] for p in local_pts]; ys = [p[1] for p in local_pts]
    x0, y0, w, h = min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)
    L = [(x0, y0), (x0 + w, y0), (x0, y0 + h)]; T = [0.0, 0.5, 0.5]
    P = xform(L, *tf) if tf else L
    return solve_affine(P, T)

def user_grad(x1, y1, x2, y2):
    dx, dy = x2 - x1, y2 - y1; L2 = dx * dx + dy * dy
    return dx / L2, dy / L2, -(x1 * dx + y1 * dy) / L2

# ---------------- 2D shapes in icon (SVG) units ----------------
def rrect(x, y, w, h, r, n=8):
    r = min(r, w / 2, h / 2); pts = []
    for cx, cy, a0 in ((x + w - r, y + r, -90), (x + w - r, y + h - r, 0), (x + r, y + h - r, 90), (x + r, y + r, 180)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n); pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts

def circle(cx, cy, r, n=40):
    return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]

def xform(pts, tx=0, ty=0, rot=0, sx=1, sy=1):
    """SVG transform="translate(tx ty) scale(sx sy) rotate(rot)" applied to local points."""
    c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    return [(tx + sx * (x * c - y * s), ty + sy * (x * s + y * c)) for x, y in pts]

def arc(cx, cy, r, a0, a1, n=14):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]

def stroke_v(p0, p1, p2, w, n=10):
    """outline of the stroked path p0-p1-p2 with round caps and joins, as the icons' SVG strokes"""
    r = w / 2; a1 = math.degrees(math.atan2(p1[1] - p0[1], p1[0] - p0[0])); a2 = math.degrees(math.atan2(p2[1] - p1[1], p2[0] - p1[0]))
    d = (a2 - a1 + 180) % 360 - 180
    def join(side):
        if (side > 0) == (d > 0):   # inner corner: the two edges meet in one point
            m = math.radians(a1 + d / 2 + side); q = r / math.cos(math.radians(d / 2))
            return [(p1[0] + q * math.cos(m), p1[1] + q * math.sin(m))]
        return arc(p1[0], p1[1], r, a1 + side, a1 + side + d, n)
    return arc(p0[0], p0[1], r, a1 + 90, a1 + 270, n) + join(-90) + arc(p2[0], p2[1], r, a2 - 90, a2 + 90, n) + join(90)[::-1]

def shield_half(left):
    """the shield icon's path, widened by its 7-unit round stroke (hull of circles along it) and cut at x = 50"""
    def bez(a, b, c, d, n=14):
        return [tuple((1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t * t * c[k] + t ** 3 * d[k] for k in (0, 1)) for t in (i / n for i in range(1, n + 1))]
    path = [(50, 18), (76, 27), (76, 50)] + bez((76, 50), (76, 66), (66, 78), (50, 85)) + bez((50, 85), (34, 78), (24, 66), (24, 50)) + [(24, 27)]
    dots = sorted({(round(x + 3.5 * math.cos(2 * math.pi * i / 48), 4), round(y + 3.5 * math.sin(2 * math.pi * i / 48), 4)) for x, y in path for i in range(48)})
    def half_hull(pts):
        h = []
        for p in pts:
            while len(h) > 1 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 1e-6: h.pop()
            h.append(p)
        return h[:-1]
    hull = half_hull(dots) + half_hull(dots[::-1]); out = []
    inside = (lambda p: p[0] <= 50) if left else (lambda p: p[0] >= 50)
    for a, b in zip(hull, hull[1:] + hull[:1]):
        if inside(a): out.append(a)
        if inside(a) != inside(b): out.append((50, a[1] + (b[1] - a[1]) * (50 - a[0]) / (b[0] - a[0])))
    return [p for i, p in enumerate(out) if math.dist(p, out[i - 1]) > 0.05]

def symbol(key):
    """[(points, shade, front, grad)]; front shapes carry the icon's drop shadow, so they sit a bit forward.
    grad = gradient position as an affine function of icon (SVG) coords, as the SVG defines it."""
    if key == "futels":   # mark viewBox -4 -4 60 64, scaled about (26, 28) to the icon size; gradients are userSpaceOnUse
        k = 1.18
        o = lambda p: [(x * k + 50 - 26 * k, y * k + 50 - 28 * k) for x, y in p]
        def ug(x1, y1, x2, y2):
            (X1, Y1), (X2, Y2) = o([(x1, y1), (x2, y2)]); return user_grad(X1, Y1, X2, Y2)
        return [(o(rrect(0, 0, 17, 56, 6.5)), "a", False, ug(0, 0, 17, 56)),
                (o(rrect(21, 0, 31, 17, 6.5)), "b", True, ug(21, 0, 52, 17)),
                (o(rrect(21, 21, 21, 17, 6.5)), "c", False, ug(21, 21, 42, 38))]
    def R(*a, **kw):  # plain shape with its own-box gradient
        pts = rrect(*a, **kw); return pts, bbox_grad(pts)
    def X(local, tf):  # transformed shape
        return xform(local, *tf), bbox_grad(local, tf)
    out = []
    def add(pg, shade, front=False):
        out.append((pg[0], shade, front, pg[1]))
    if key == "ai":
        add(X(rrect(-21, -21, 42, 42, 10), (44, 54, 45)), "md")
        add(X(rrect(-12, -12, 24, 24, 6.5), (70, 30, 45)), "l", True)
        add(X(rrect(-5, -5, 10, 10, 2.8), (79, 71, 45)), "m")
    elif key == "agriculture":
        leaf1 = [(15, 27), (29, 27)] + arc(29, 44, 17, -90, 0)[1:] + [(46, 56), (32, 56)] + arc(32, 39, 17, 90, 180)[1:]
        leaf2 = [(89, 14), (72, 14)] + arc(72, 34, 20, -90, -180)[1:] + [(52, 48), (69, 48)] + arc(69, 28, 20, 90, 0)[1:]
        add(R(44.5, 50, 11, 36, 5.5), "d"); add((leaf1, bbox_grad(leaf1)), "l"); add((leaf2, bbox_grad(leaf2)), "m", True)
    elif key == "education":
        add(R(29, 47, 42, 32, 12), "l")
        add(X(rrect(-27, -27, 54, 54, 8), (50, 39, 45, 1, 0.5)), "md", True)
        add(R(82, 39, 5.5, 23, 2.75), "d"); c = circle(84.75, 67, 5.5); add((c, bbox_grad(c)), "d")
    elif key == "finance":
        add(R(18, 52, 17, 32, 6.5), "l"); add(R(41.5, 36, 17, 48, 6.5), "m"); add(R(65, 17, 17, 67, 6.5), "d", True)
    elif key == "web":
        add(R(15, 18, 70, 16, 8), "l")
        for cx in (25, 33.5, 42):
            c = circle(cx, 26, 2.7); add((c, (0, 0, 0)), "white", True)
        add(R(15, 39, 32, 44, 9), "md", True); add(R(52, 39, 33, 19.5, 8.5), "m"); add(R(52, 63.5, 33, 19.5, 8.5), "l")
    elif key == "security":
        add(R(21, 43, 58, 42, 12), "md", True); add(R(46, 54, 8, 20, 4), "white", True)
        out.append(("shackle", "l", False, bbox_grad([(29.5, 14.5), (70.5, 46)])))
    elif key == "climate":
        cloud = [(28, 70), (70, 70)] + arc(70, 55, 15, 90, -90)[1:] + arc(51.73, 50.35, 21, -29.5, -170.8)[1:] + arc(29.5, 58.5, 11.6, -82.6, -262.6)[1:-1]
        sun = circle(64, 34, 19)
        add((sun, bbox_grad(sun)), "l"); add((cloud, bbox_grad(cloud)), "m", True)
        for x in (34, 47, 60): add(R(x, 76, 7, 13, 3.5), "d")
    elif key == "shield":
        g = bbox_grad([(24, 18), (76, 85)])   # both halves share the whole path's gradient box
        add((shield_half(True), g), "m"); add((shield_half(False), g), "d")
        add((stroke_v((37.5, 50.5), (46.5, 59.5), (63.5, 41), 7), (0, 0, 0)), "white", True)
    elif key == "developer":
        for x0, x1 in ((32, 16), (68, 84)):
            add((stroke_v((x0, 33), (x1, 50), (x0, 67), 10.5), bbox_grad([(min(x0, x1), 33), (max(x0, x1), 67)])), "md")
        add(X(rrect(-5.75, -29, 11.5, 58, 5.75), (50, 50, 13)), "br", True)
    else:
        raise SystemExit("unknown symbol " + key)
    return out

S = 0.021   # icon unit -> metres (a 70-unit icon is about 1.5 m across, inside a 2.6 m tile)

def solid(name, pts, depth, bevel, mat, y=0.0, parent=None):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    vs = [bm.verts.new(((x - 50) * S, 0, -(yy - 50) * S)) for x, yy in pts]
    f = bm.faces.new(vs)
    if f.normal.y > 0: f.normal_flip()
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob)
    so = ob.modifiers.new("t", "SOLIDIFY"); so.thickness = depth; so.offset = 0
    b = ob.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 4; b.limit_method = "ANGLE"; b.angle_limit = math.radians(35); b.harden_normals = True
    for p in me.polygons: p.use_smooth = True
    ob.data.materials.append(mat); ob.location.y = y
    if parent: ob.parent = parent
    return ob

def make_symbol(key, parent, emit=0.0):
    ck = "futels" if key == "futels" else key
    for i, (pts, shade, front, grad) in enumerate(symbol(key)):
        mat = shape_mat(f"{key}{i}-{shade}", stops_of(ck, shade), grad, VEIL.get(f"{key}-{shade}"))
        if pts == "shackle":
            cu = bpy.data.curves.new("shackle", "CURVE"); cu.dimensions = "3D"
            sp = cu.splines.new("BEZIER"); sp.bezier_points.add(4)
            P = [(34, 46), (34, 36), (50, 19), (66, 36), (66, 46)]
            for bp, (x, yy) in zip(sp.bezier_points, P):
                bp.co = ((x - 50) * S, 0, -(yy - 50) * S); bp.handle_left_type = bp.handle_right_type = "AUTO"
            cu.bevel_depth = 4.5 * S; cu.bevel_resolution = 6; cu.use_fill_caps = True
            ob = bpy.data.objects.new("shackle", cu); sc.collection.objects.link(ob); ob.data.materials.append(mat)
            ob.parent = parent; ob.location.y = 0.02
            continue
        depth = 0.05 if shade == "white" else 0.13
        y = (-0.075 if shade == "white" else (-0.03 if front else 0.0))
        solid(f"{key}{i}", pts, depth, 0.03 if shade != "white" else 0.012, mat, y, parent)

# ---------------- glass tile ----------------
def glass_mat():
    m = bpy.data.materials.new("Glass"); m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (1, 1, 1, 1)
    p.inputs["Transmission Weight"].default_value = 1.0; p.inputs["Roughness"].default_value = 0.02; p.inputs["IOR"].default_value = 1.5
    ab = m.node_tree.nodes.new("ShaderNodeVolumeAbsorption"); ab.inputs["Color"].default_value = lin("#E4EAEE"); ab.inputs["Density"].default_value = 0.12
    m.node_tree.links.new(ab.outputs[0], m.node_tree.nodes["Material Output"].inputs["Volume"])
    return m
GLASS = glass_mat()

def tile(name, size=2.6, thick=0.5):
    pts = rrect(50 - size / S / 2, 50 - size / S / 2, size / S, size / S, size / S * 0.24, 12)
    ob = solid(name, pts, thick, 0.12, GLASS)
    ob.modifiers["b"].segments = 8; ob.visible_shadow = False
    return ob

def tile_with(key, loc=(0, 0, 0), rot_z=0.0, scale=1.0, emit=0.6):
    root = bpy.data.objects.new(f"root-{key}", None); sc.collection.objects.link(root)
    t = tile(f"tile-{key}"); t.parent = root
    make_symbol(key, root, emit)
    root.location = loc; root.rotation_euler = (0, 0, math.radians(rot_z)); root.scale = (scale,) * 3
    return root

# ---------------- world and lights (as the Shield scene: flat white for the camera and straight-through glass) ----------------
world = bpy.data.worlds.new("W"); sc.world = world; world.use_nodes = True
wn, wl = world.node_tree.nodes, world.node_tree.links; wn.clear()
wo = wn.new("ShaderNodeOutputWorld"); env = wn.new("ShaderNodeTexEnvironment")
env.image = bpy.data.images.load(os.path.join(bpy.utils.system_resource("DATAFILES"), "studiolights", "world", "studio.exr"))
bg_env = wn.new("ShaderNodeBackground"); bg_env.inputs["Strength"].default_value = 2.6
bg_flat = wn.new("ShaderNodeBackground"); bg_flat.inputs["Color"].default_value = (1, 1, 1, 1); bg_flat.inputs["Strength"].default_value = float(os.environ.get("HG_FLAT", "0.913"))   # page grey #f5f5f5 straight from the render
lp = wn.new("ShaderNodeLightPath"); mix = wn.new("ShaderNodeMixShader")
wl.new(env.outputs["Color"], bg_env.inputs["Color"])
def _m(op, x, y=None):
    n = wn.new("ShaderNodeMath"); n.operation = op
    wl.new(x, n.inputs[0]) if not isinstance(x, (int, float)) else n.inputs[0].__setattr__("default_value", x)
    if y is not None:
        wl.new(y, n.inputs[1]) if not isinstance(y, (int, float)) else n.inputs[1].__setattr__("default_value", y)
    return n.outputs[0]
straight = _m("MULTIPLY", _m("MULTIPLY", lp.outputs["Is Transmission Ray"], _m("LESS_THAN", lp.outputs["Diffuse Depth"], 0.5)), _m("LESS_THAN", lp.outputs["Glossy Depth"], 0.5))
wl.new(_m("MAXIMUM", lp.outputs["Is Camera Ray"], straight), mix.inputs[0])
wl.new(bg_env.outputs[0], mix.inputs[1]); wl.new(bg_flat.outputs[0], mix.inputs[2]); wl.new(mix.outputs[0], wo.inputs["Surface"])

target = bpy.data.objects.new("Target", None); sc.collection.objects.link(target)
def area(name, loc, size, power, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, "AREA"); l.size = size; l.energy = power; l.color = color
    o = bpy.data.objects.new(name, l); o.location = loc; sc.collection.objects.link(o)
    c = o.constraints.new("TRACK_TO"); c.target = target; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
area("Key", (-4.0, -5.0, 4.0), 5, 1700)
area("RimL", (-4.5, 3.5, 2.0), 2.5, 1500)
area("RimR", (4.5, 3.0, 1.0), 2.5, 1700)
area("Fill", (5.0, -5.0, -2.0), 6, 450)
for _x, _ry in ((-6.5, 60), (6.0, -60)):   # dark panels out of view: crisp dark lines on the glass edges
    bpy.ops.mesh.primitive_plane_add(size=1, location=(_x, -1.5, 0.3)); fl = bpy.context.active_object
    fl.scale = (2.2, 5.0, 1); fl.rotation_euler = (math.radians(90), math.radians(_ry), 0)
    mf = bpy.data.materials.new("Flag"); mf.use_nodes = True
    mf.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.004, 0.006, 0.006, 1)
    fl.data.materials.append(mf); fl.visible_camera = False; fl.visible_shadow = False

cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 50
c = cam.constraints.new("TRACK_TO"); c.target = target; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"

# ---------------- animation ----------------
SLIDES = ["ai", "agriculture", "education", "finance", "security", "climate"]             # the big tile turns through these
CLUSTER = ["ai", "education", "agriculture", "shield", "finance", "developer", "web", "security"]     # the closing 3 x 3 group, around the climate tile
# A loop: opening, six slides of STEP frames, the group at LAST (encode_film.py rests there), then it closes back into the
# Futels mark. Frame LAST + RETURN would be frame 1 again, so the last frame to render is LAST + RETURN - 1.
OPEN_END, STEP, TURN, LAST, RETURN = 18, 26, 14, 210, 24
END_START = OPEN_END + len(SLIDES) * STEP
sc.frame_start, sc.frame_end = 1, LAST + RETURN - 1
R0 = -14.0

def key(obj, path, frame, value, interp="BEZIER", easing="AUTO"):
    setattr(obj, path, value) if not isinstance(value, tuple) else setattr(obj, path, value)
    obj.keyframe_insert(path, frame=frame)
    for fc in obj.animation_data.action.fcurves:
        if fc.data_path == path:
            for kp in fc.keyframe_points:
                if round(kp.co[0]) == frame: kp.interpolation, kp.easing = interp, easing

spinner = bpy.data.objects.new("spinner", None); sc.collection.objects.link(spinner)
big = tile("tile-big"); big.parent = spinner
groups = {}
for k in ["futels"] + SLIDES:
    g = bpy.data.objects.new(f"sym-{k}", None); sc.collection.objects.link(g); g.parent = spinner
    make_symbol(k, g, 0.0)
    groups[k] = g

def show(k, frame):
    """only group k renders from this frame on"""
    for name, g in groups.items():
        for ch in g.children:
            ch.hide_render = (name != k); ch.keyframe_insert("hide_render", frame=frame)
            for fc in ch.animation_data.action.fcurves:
                for kp in fc.keyframe_points: kp.interpolation = "CONSTANT"
show("futels", 1)

def rz(deg): return (0.0, 0.0, math.radians(deg))
key(spinner, "rotation_euler", 1, rz(-22), "LINEAR")
key(spinner, "rotation_euler", OPEN_END, rz(-17), "QUAD", "EASE_IN")
prev = -17
for i, k in enumerate(SLIDES):
    a = OPEN_END + i * STEP
    key(spinner, "rotation_euler", a, rz(prev), "QUAD", "EASE_IN")
    key(spinner, "rotation_euler", a + 7, rz(90), "CONSTANT")         # edge on: swap the symbol
    show(k, a + 8)
    key(spinner, "rotation_euler", a + 8, rz(-90), "QUAD", "EASE_OUT")
    key(spinner, "rotation_euler", a + TURN, rz(R0), "LINEAR")
    prev = R0 + 4
    if i < len(SLIDES) - 1:
        key(spinner, "rotation_euler", a + STEP, rz(prev), "QUAD", "EASE_IN")

# ending: the big climate tile shrinks into the middle of a 3 x 3 group; the other eight pop in around it.
# All faces stay turned a little to the left: from about 7 degrees the other way a light reflects in them and washes the colour out.
GAP = 1.1
spots = [(-GAP, GAP), (0, GAP), (GAP, GAP), (-GAP, 0), (GAP, 0), (-GAP, -GAP), (0, -GAP), (GAP, -GAP)]
E0, END = END_START, LAST + RETURN
key(spinner, "rotation_euler", E0, rz(R0 + 4), "CUBIC", "EASE_IN_OUT")
key(spinner, "rotation_euler", E0 + 18, rz(-6), "QUAD", "EASE_OUT")
key(spinner, "rotation_euler", LAST, rz(-3), "QUAD", "EASE_IN")
key(spinner, "scale", E0, (1.0, 1.0, 1.0), "CUBIC", "EASE_IN_OUT")
key(spinner, "scale", E0 + 18, (0.39, 0.39, 0.39), "LINEAR")
key(spinner, "scale", LAST, (0.39, 0.39, 0.39), "CUBIC", "EASE_IN_OUT")
# return: the middle tile turns, swaps to the Futels mark edge-on and grows back to where frame 1 starts
key(spinner, "rotation_euler", LAST + 9, rz(-90), "CONSTANT")
show("futels", LAST + 10)
key(spinner, "rotation_euler", LAST + 10, rz(90), "QUAD", "EASE_OUT")
key(spinner, "rotation_euler", END, rz(-22), "LINEAR")
key(spinner, "scale", END, (1.0, 1.0, 1.0), "LINEAR")
for j, k in enumerate(CLUSTER):
    x, z = spots[j]; rot = -9 + x * 4
    r = tile_with(k, loc=(x, 0, z), rot_z=rot, scale=0.39, emit=0.0)
    s0, s1 = E0 + 8 + round(j * 1.5), LAST + j // 3          # one after another in; almost together out
    key(r, "scale", 1, (0.0, 0.0, 0.0), "CONSTANT")
    key(r, "scale", s0, (0.0, 0.0, 0.0), "BACK", "EASE_OUT")
    key(r, "scale", s0 + 14, (0.39, 0.39, 0.39), "LINEAR")
    key(r, "scale", s1, (0.39, 0.39, 0.39), "CUBIC", "EASE_IN")
    key(r, "scale", s1 + 9, (0.0, 0.0, 0.0), "CONSTANT")
    key(r, "rotation_euler", s0, rz(rot - 60), "CUBIC", "EASE_OUT")
    key(r, "rotation_euler", s0 + 14, rz(rot), "QUAD", "EASE_OUT")
    key(r, "rotation_euler", s1, rz(rot + 3), "CUBIC", "EASE_IN")
    key(r, "rotation_euler", s1 + 9, rz(rot - 57), "LINEAR")

# camera: opening -> product framing -> pulled back for the cluster
key(cam, "location", 1, (3.2, -11.7, 1.7), "LINEAR")
key(cam, "location", OPEN_END, (3.05, -11.65, 1.65), "CUBIC", "EASE_IN_OUT")
key(cam, "location", OPEN_END + TURN, (2.1, -11.2, 1.05), "LINEAR")
key(cam, "location", E0 - 6, (2.0, -11.1, 1.0), "CUBIC", "EASE_IN_OUT")
key(cam, "location", E0 + 24, (1.45, -12.3, 1.0), "QUAD", "EASE_OUT")
key(cam, "location", LAST, (1.4, -12.1, 0.95), "CUBIC", "EASE_IN_OUT")
key(cam, "location", END, (3.2, -11.7, 1.7), "LINEAR")
cam.data.shift_x = -0.15; cam.data.shift_y = 0.035
key(target, "location", E0 - 6, (0.0, 0.0, 0.0), "CUBIC", "EASE_IN_OUT")
key(target, "location", E0 + 24, (0.0, 0.0, 0.05), "LINEAR")
key(target, "location", LAST, (0.0, 0.0, 0.05), "CUBIC", "EASE_IN_OUT")
key(target, "location", END, (0.0, 0.0, 0.0), "LINEAR")

r = sc.render
r.resolution_x, r.resolution_y, r.resolution_percentage = 1440, 900, RES
sc.view_settings.view_transform = "Standard"; sc.view_settings.look = "None"; sc.view_settings.exposure = 0.0   # icon colours, pre-corrected in shape_mat (HG_K / HG_R)
r.engine = "CYCLES"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.device = "CPU"
sc.cycles.max_bounces = 16; sc.cycles.transmission_bounces = 12; sc.cycles.glossy_bounces = 6
sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGB"
frames = range(*(lambda a, b: (a, b + 1))(*map(int, FRAMES.split("-")))) if "-" in FRAMES else [int(f) for f in FRAMES.split(",")]
import time
for f in frames:
    r.filepath = os.path.join(OUT, f"{f:04d}.png")
    if os.path.exists(r.filepath): continue            # already there: a stopped render can go on with the same command
    t = time.time(); sc.frame_set(f); bpy.ops.render.render(write_still=True)
    print(f"FRAME {f} {time.time() - t:.1f}s", flush=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "home_anim.blend"))
print("DONE")
