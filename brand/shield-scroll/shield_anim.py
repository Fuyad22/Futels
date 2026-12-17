# Futels Shield scroll animation: the Shield logo inside a thick glass shield; red "scam" shards fly in,
# hit the glass, break into pieces (each hit sends a teal ripple), then the tick lights up.
# usage: blender -b --factory-startup --python shield_anim.py -- <out_dir> <engine CYCLES|EEVEE> <frames "60" or "1-120"> <res %> <samples>
import bpy, bmesh, math, random, sys, os
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
OUT, ENGINE, FRAMES, RES, SAMPLES = args[0], args[1], args[2], int(args[3]), int(args[4])
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.frame_start, sc.frame_end = 1, 120
sc.render.fps = 30
random.seed(11)

def lin(h):
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)

TEAL_L, TEAL, TEAL_D = lin("#4EB49D"), lin("#27A387"), lin("#12685A")

# ---------------- shield outline: the brand icon path, with the icon's round stroke as a round offset ----------------
def cubic(p0, p1, p2, p3, n):
    pts = []
    for i in range(1, n + 1):
        t = i / n; u = 1 - t
        pts.append((u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                    u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1]))
    return pts

def line(a, b, n):
    return [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]

# SVG: M50 18 L76 27 V50 C76 66 66 78 50 85 C34 78 24 66 24 50 V27 Z
path = [(50, 18)]
path += line((50, 18), (76, 27), 6)
path += line((76, 27), (76, 50), 6)
path += cubic((76, 50), (76, 66), (66, 78), (50, 85), 24)
path += cubic((50, 85), (34, 78), (24, 66), (24, 50), 24)
path += line((24, 50), (24, 27), 6)
path += line((24, 27), (50, 18), 6)[:-1]

def round_offset(poly, r, arc_steps=6):
    """Outward offset of a convex polygon (clockwise in SVG coords) with round joins."""
    n = len(poly); out = []
    def normal(a, b):
        dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy)
        return (dy / l, -dx / l)  # outward for this winding in y-down coords
    for i in range(n):
        p, a, b = poly[i], poly[i - 1], poly[(i + 1) % n]
        n1, n2 = normal(a, p), normal(p, b)
        a1, a2 = math.atan2(n1[1], n1[0]), math.atan2(n2[1], n2[0])
        d = (a2 - a1 + math.pi) % (2 * math.pi) - math.pi
        steps = max(1, int(abs(d) / (math.pi / 2) * arc_steps * 2))
        for k in range(steps + 1):
            ang = a1 + d * k / steps
            q = (p[0] + r * math.cos(ang), p[1] + r * math.sin(ang))
            if not out or math.hypot(q[0] - out[-1][0], q[1] - out[-1][1]) > 1e-4:
                out.append(q)
    if math.hypot(out[0][0] - out[-1][0], out[0][1] - out[-1][1]) < 1e-4:
        out.pop()
    return out

def to_world(poly, scale, cy=51.5):
    return [((x - 50) / scale, -(y - cy) / scale) for x, y in poly]

def shield_mesh(name, poly2d, thick, bevel, segs=6):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    vs = [bm.verts.new((x, 0, z)) for x, z in poly2d]
    f = bm.faces.new(vs)
    if f.normal.y > 0: f.normal_flip()
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob)
    s = ob.modifiers.new("thick", "SOLIDIFY"); s.thickness = thick; s.offset = 0
    b = ob.modifiers.new("bevel", "BEVEL"); b.width = bevel; b.segments = segs; b.limit_method = "ANGLE"
    b.angle_limit = math.radians(40); b.harden_normals = True
    for p in me.polygons: p.use_smooth = True
    return ob

outer_poly = to_world(round_offset(path, 7.5), 31)
inner_poly = to_world(round_offset(path, 2.0), 31 / 0.78)
glass = shield_mesh("Glass", outer_poly, 0.44, 0.11, 8)
inner = shield_mesh("Logo", inner_poly, 0.12, 0.035, 5)

# ---------------- materials ----------------
def new_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes["Principled BSDF"]

m_glass, nn, ll, p = new_mat("Glass")
p.inputs["Base Color"].default_value = lin("#EEF9F5")
p.inputs["Transmission Weight"].default_value = 1.0
p.inputs["Roughness"].default_value = 0.02
p.inputs["IOR"].default_value = 1.5
try:
    m_glass.surface_render_method = "DITHERED"; m_glass.use_raytrace_refraction = True; m_glass.thickness_mode = "SLAB"
except Exception: pass
glass.data.materials.append(m_glass)
_ab = m_glass.node_tree.nodes.new("ShaderNodeVolumeAbsorption"); _ab.inputs["Color"].default_value = lin("#3DB592"); _ab.inputs["Density"].default_value = 0.9
m_glass.node_tree.links.new(_ab.outputs[0], m_glass.node_tree.nodes["Material Output"].inputs["Volume"])
# dark panels out of view: the glass edges reflect them as crisp dark lines
for _x, _ry in ((-6.5, 60), (6.0, -60)):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(_x, -1.5, 0.3)); _fl = bpy.context.active_object
    _fl.scale = (2.2, 5.0, 1); _fl.rotation_euler = (math.radians(90), math.radians(_ry), 0)
    _mf = bpy.data.materials.new("Flag"); _mf.use_nodes = True
    _bs = _mf.node_tree.nodes["Principled BSDF"]; _bs.inputs["Base Color"].default_value = (0.004, 0.006, 0.006, 1); _bs.inputs["Roughness"].default_value = 1
    _fl.data.materials.append(_mf); _fl.visible_camera = False; _fl.visible_shadow = False
glass.visible_shadow = False   # let the lights reach the logo inside

m_logo, nn, ll, p = new_mat("Logo")
tc = nn.new("ShaderNodeTexCoord"); sep = nn.new("ShaderNodeSeparateXYZ"); mr = nn.new("ShaderNodeMapRange"); ramp = nn.new("ShaderNodeValToRGB")
ll.new(tc.outputs["Object"], sep.inputs[0]); ll.new(sep.outputs["X"], mr.inputs["Value"])
mr.inputs["From Min"].default_value = -0.7; mr.inputs["From Max"].default_value = 0.7
ll.new(mr.outputs["Result"], ramp.inputs["Fac"])
ramp.color_ramp.elements[0].color = lin("#3FB096"); ramp.color_ramp.elements[1].color = lin("#1B7D6A")
ramp.color_ramp.elements[1].position = 0.8
ll.new(ramp.outputs["Color"], p.inputs["Base Color"])
p.inputs["Roughness"].default_value = 0.28
p.inputs["Coat Weight"].default_value = 1.0; p.inputs["Coat Roughness"].default_value = 0.08
inner.data.materials.append(m_logo)

m_tick, nn, ll, p_tick = new_mat("Tick")
p_tick.inputs["Base Color"].default_value = (1, 1, 1, 1)
p_tick.inputs["Roughness"].default_value = 0.2
p_tick.inputs["Emission Color"].default_value = lin("#E9FFF8")
p_tick.inputs["Emission Strength"].default_value = 1.2

m_red, nn, ll, p = new_mat("Scam")
p.inputs["Base Color"].default_value = lin("#A00A06")
p.inputs["Roughness"].default_value = 0.16
p.inputs["Coat Weight"].default_value = 1.0
p.inputs["Emission Color"].default_value = lin("#FF2A12"); p.inputs["Emission Strength"].default_value = 0.25

def ring_mat(i):
    m = bpy.data.materials.new(f"Ring{i}"); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    o = nt.nodes.new("ShaderNodeOutputMaterial"); mix = nt.nodes.new("ShaderNodeMixShader")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = lin("#3FE0B8"); em.inputs["Strength"].default_value = 9.0
    nt.links.new(tr.outputs[0], mix.inputs[1]); nt.links.new(em.outputs[0], mix.inputs[2]); nt.links.new(mix.outputs[0], o.inputs["Surface"])
    mix.inputs[0].default_value = 0.0
    try: m.surface_render_method = "BLENDED"
    except Exception: pass
    return m, mix.inputs[0]

# ---------------- tick (on the logo's face, inside the glass) ----------------
bpy.ops.curve.primitive_bezier_curve_add(); tick = bpy.context.active_object; tick.name = "Tick"
sp = tick.data.splines[0]; sp.bezier_points.add(1)
for bp, (x, y) in zip(sp.bezier_points, [(37.5, 50.5), (46.5, 59.5), (63.5, 41)]):
    bp.co = ((x - 50) / (31 / 0.78), 0, -(y - 51.5) / (31 / 0.78))
    bp.handle_left_type = bp.handle_right_type = "VECTOR"
tick.data.bevel_depth = 0.058; tick.data.bevel_resolution = 6; tick.data.use_fill_caps = True
tick.location = (0, -0.1, 0)
tick.data.materials.append(m_tick)

# ---------------- world: flat background for the camera, studio HDRI for reflections ----------------
world = bpy.data.worlds.new("W"); sc.world = world; world.use_nodes = True
wn, wl = world.node_tree.nodes, world.node_tree.links; wn.clear()
wo = wn.new("ShaderNodeOutputWorld"); env = wn.new("ShaderNodeTexEnvironment")
env.image = bpy.data.images.load(os.path.join(bpy.utils.system_resource("DATAFILES"), "studiolights", "world", "studio.exr"))
bg_env = wn.new("ShaderNodeBackground"); bg_env.inputs["Strength"].default_value = 2.6
bg_flat = wn.new("ShaderNodeBackground"); bg_flat.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1); bg_flat.inputs["Strength"].default_value = 7.0
lp = wn.new("ShaderNodeLightPath"); mix = wn.new("ShaderNodeMixShader")
wl.new(env.outputs["Color"], bg_env.inputs["Color"])
# white for the camera, and for rays that only passed straight through glass; studio light for everything else
def _m(op, x, y=None):
    n = wn.new("ShaderNodeMath"); n.operation = op
    wl.new(x, n.inputs[0]) if not isinstance(x, (int, float)) else n.inputs[0].__setattr__("default_value", x)
    if y is not None:
        wl.new(y, n.inputs[1]) if not isinstance(y, (int, float)) else n.inputs[1].__setattr__("default_value", y)
    return n.outputs[0]
straight = _m("MULTIPLY", _m("MULTIPLY", lp.outputs["Is Transmission Ray"], _m("LESS_THAN", lp.outputs["Diffuse Depth"], 0.5)), _m("LESS_THAN", lp.outputs["Glossy Depth"], 0.5))
wl.new(_m("MAXIMUM", lp.outputs["Is Camera Ray"], straight), mix.inputs[0]); wl.new(bg_env.outputs[0], mix.inputs[1]); wl.new(bg_flat.outputs[0], mix.inputs[2])
wl.new(mix.outputs[0], wo.inputs["Surface"])

def area(name, loc, size, power, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, "AREA"); l.size = size; l.energy = power; l.color = color
    o = bpy.data.objects.new(name, l); o.location = loc; sc.collection.objects.link(o)
    c = o.constraints.new("TRACK_TO"); c.target = glass; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
area("Key", (-4.0, -5.0, 4.0), 5, 1700)
area("RimL", (-4.5, 3.5, 2.0), 2.5, 1500)
area("RimR", (4.5, 3.0, 1.0), 2.5, 1700, (0.85, 1.0, 0.95))
area("Fill", (5.0, -5.0, -2.0), 6, 450)

# ---------------- camera: slow orbit, shield sits right of centre (room for text on the left) ----------------
cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 50; cam.data.shift_x = -0.15
cam.data.dof.use_dof = True; cam.data.dof.focus_object = glass; cam.data.dof.aperture_fstop = 5.6
tgt = bpy.data.objects.new("Target", None); sc.collection.objects.link(tgt); tgt.location = (0, 0, -0.05)
c = cam.constraints.new("TRACK_TO"); c.target = tgt; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
cam.location = (3.4, -8.4, 1.5); cam.keyframe_insert("location", frame=1)
cam.location = (1.3, -9.2, 0.45); cam.keyframe_insert("location", frame=120)

# ---------------- shards, pieces and ripples ----------------
def shard_mesh(name, r):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r)
    for v in bm.verts: v.co *= random.uniform(0.75, 1.2)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); ob.data.materials.append(m_red)
    return ob

def set_ease(idblock, plan):
    """plan: {frame: (interpolation, easing)} applied to every key of that frame on this datablock."""
    ad = idblock.animation_data
    if not ad or not ad.action: return
    for fc in ad.action.fcurves:
        for kp in fc.keyframe_points:
            f = round(kp.co[0])
            if f in plan:
                kp.interpolation, kp.easing = plan[f]

dg = bpy.context.evaluated_depsgraph_get()
glass_eval = glass.evaluated_get(dg)

def inside(x, z, poly, k=0.78):
    # point in the (convex) outline, shrunk toward the centre by k
    cx, cz = 0, -0.05
    x, z = cx + (x - cx) / k, cz + (z - cz) / k
    n = len(poly); sgn = None
    for i in range(n):
        ax, az = poly[i]; bx, bz = poly[(i + 1) % n]
        cr = (bx - ax) * (z - az) - (bz - az) * (x - ax)
        if abs(cr) < 1e-9: continue
        s = cr > 0
        if sgn is None: sgn = s
        elif s != sgn: return False
    return True

N_SHARDS = 14
hits = sorted(34 + i * 4.3 + random.uniform(-1.5, 1.5) for i in range(N_SHARDS))
for i, h in enumerate(hits):
    h = round(h)
    # where it hits: a random point on the glass front (found by a ray)
    for _try in range(2000):
        tx, tz = random.uniform(-1.0, 1.0), random.uniform(-1.2, 1.1)
        if inside(tx, tz, outer_poly): break
    else:
        raise SystemExit("no hit point found inside the shield outline")
    ok, loc, nor, _ = glass_eval.ray_cast(Vector((tx, -5, tz)), Vector((0, 1, 0)))
    hit = Vector((tx, (loc.y if ok else -0.22) - 0.03, tz))
    # where it starts: off to the sides / top / bottom, in front of the glass
    ang = random.uniform(0, 2 * math.pi)
    far = 0.62 if i < 4 else 1.0                      # the first few are already in view at the start
    start = Vector((math.cos(ang) * 5.6 * far - 0.6, random.uniform(-3.2, -0.8), math.sin(ang) * 3.3 * far))
    dur = random.randint(28, 40)
    s0 = h - dur
    sz = random.uniform(0.09, 0.17)
    sh = shard_mesh(f"Shard{i}", sz)
    sh.scale = (random.uniform(.7, 1.5), random.uniform(.5, .9), random.uniform(.7, 1.5))
    base_scale = tuple(sh.scale)
    sh.location = start; sh.rotation_euler = [random.uniform(0, 6.28) for _ in range(3)]
    sh.keyframe_insert("location", frame=s0); sh.keyframe_insert("rotation_euler", frame=s0); sh.keyframe_insert("scale", frame=h)
    sh.location = hit; sh.rotation_euler = [r + random.uniform(-5, 5) for r in sh.rotation_euler]
    sh.keyframe_insert("location", frame=h); sh.keyframe_insert("rotation_euler", frame=h)
    sh.scale = (0, 0, 0); sh.keyframe_insert("scale", frame=h + 1)
    set_ease(sh, {s0: ("QUAD", "EASE_IN"), h: ("CONSTANT", "AUTO")})

    # pieces: appear at the hit, fly back out, fall a little, shrink away
    for k in range(7):
        fr = shard_mesh(f"Piece{i}_{k}", sz * random.uniform(0.22, 0.42))
        fr.location = hit; fr.scale = (0, 0, 0)
        fr.keyframe_insert("scale", frame=h); fr.keyframe_insert("location", frame=h + 1)
        fr.scale = (1, 1, 1); fr.keyframe_insert("scale", frame=h + 1)
        out = Vector((random.uniform(-1, 1), -random.uniform(0.5, 1.4), random.uniform(-0.6, 1))).normalized() * random.uniform(0.7, 1.6)
        life = random.randint(18, 28)
        fr.location = hit + out + Vector((0, 0, -0.45)); fr.keyframe_insert("location", frame=h + 1 + life)
        fr.rotation_euler = (0, 0, 0); fr.keyframe_insert("rotation_euler", frame=h + 1)
        fr.rotation_euler = [random.uniform(-9, 9) for _ in range(3)]; fr.keyframe_insert("rotation_euler", frame=h + 1 + life)
        fr.scale = (0, 0, 0); fr.keyframe_insert("scale", frame=h + 1 + life)
        set_ease(fr, {h: ("CONSTANT", "AUTO"), h + 1: ("QUAD", "EASE_OUT")})
        # the scale shrinks with ease-in (separate curve: fix after the shared plan)
        for fc in fr.animation_data.action.fcurves:
            if fc.data_path == "scale":
                for kp in fc.keyframe_points:
                    if round(kp.co[0]) == h + 1: kp.interpolation, kp.easing = "QUAD", "EASE_IN"

    # ripple: a teal ring spreading on the glass where it hit
    bpy.ops.mesh.primitive_torus_add(major_radius=0.12, minor_radius=0.0055, major_segments=64, minor_segments=8)
    ring = bpy.context.active_object; ring.name = f"Ring{i}"
    ring.location = hit + Vector((0, 0.01, 0)); ring.rotation_euler = (math.radians(90), 0, 0)
    m, fac = ring_mat(i); ring.data.materials.append(m)
    ring.scale = (0, 0, 0); ring.keyframe_insert("scale", frame=h)
    ring.scale = (0.4, 0.4, 0.4); ring.keyframe_insert("scale", frame=h + 1)
    ring.scale = (2.3, 2.3, 2.3); ring.keyframe_insert("scale", frame=h + 13)
    set_ease(ring, {h: ("CONSTANT", "AUTO"), h + 1: ("CUBIC", "EASE_OUT")})
    fac.default_value = 0.0; fac.keyframe_insert("default_value", frame=h)
    fac.default_value = 0.85; fac.keyframe_insert("default_value", frame=h + 1)
    fac.default_value = 0.0; fac.keyframe_insert("default_value", frame=h + 13)
    set_ease(m.node_tree, {h: ("CONSTANT", "AUTO"), h + 1: ("QUAD", "EASE_IN")})

# the tick lights up once the last shard has broken
last = round(hits[-1])
es = p_tick.inputs["Emission Strength"]
es.default_value = 1.2; es.keyframe_insert("default_value", frame=last + 4)
es.default_value = 9.0; es.keyframe_insert("default_value", frame=min(118, last + 22))

print("SETUP OK", len(outer_poly), "outline points", flush=True)
# ---------------- render ----------------
r = sc.render
r.resolution_x, r.resolution_y, r.resolution_percentage = 1600, 1000, RES
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Punchy"
if ENGINE == "CYCLES":
    r.engine = "CYCLES"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.device = "CPU"
    sc.cycles.max_bounces = 16; sc.cycles.transmission_bounces = 12; sc.cycles.glossy_bounces = 6
    sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
else:
    r.engine = "BLENDER_EEVEE_NEXT"; sc.eevee.taa_render_samples = SAMPLES
    try:
        sc.eevee.use_raytracing = True; sc.eevee.ray_tracing_method = "SCREEN"
        sc.eevee.ray_tracing_options.resolution_scale = "1"
    except Exception as e: print("eevee rt", e)
r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGB"

if "-" in FRAMES:
    a, b = map(int, FRAMES.split("-")); frames = range(a, b + 1)
else:
    frames = [int(f) for f in FRAMES.split(",")]
import time
for f in frames:
    t = time.time(); sc.frame_set(f)
    r.filepath = os.path.join(OUT, f"{f:04d}.png"); bpy.ops.render.render(write_still=True)
    print(f"FRAME {f} {time.time() - t:.1f}s", flush=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "shield_scroll.blend"))
print("DONE")
