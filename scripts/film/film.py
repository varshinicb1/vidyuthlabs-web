"""The homepage film: AnalyteX opened up, closing, waking, taking a strip and a drop, and the
result on a phone. One continuous shot, rendered in Blender (Cycles) as square frames on pure
black, which the homepage plays forwards and backwards with the scroll (components/film).

Usage (Python 3.13, `pip install bpy`):
    python scripts/film/film.py <cad dir> <screens dir> <out dir> [--size 1200] [--samples 40]
        [--frames 0:281:1] [--skip-existing]

<cad dir> holds the STL files of the V2 Li enclosure kit and its flat pack (pack.stl).
<screens dir> holds the phone screens made by screens.mjs.

What the opened view leaves out on purpose: the circuit is a plain black board under a cover,
not our layout, and the parts are only the ones a customer would recognise.

Units: 1 = 10 mm. +Z is the front face, +Y the end that takes the strip.
"""
import argparse
import math
import os
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "models"))
import export as models  # noqa: E402

MM = 0.1
FPS_UNIT = 40  # frames per unit of film time
END = 7.0
GOLD = (0.83, 0.56, 0.25)

ap = argparse.ArgumentParser()
ap.add_argument("cad")
ap.add_argument("screens")
ap.add_argument("out")
ap.add_argument("--size", type=int, default=1200)
ap.add_argument("--samples", type=int, default=40)
ap.add_argument("--frames", default="0:%d:1" % (int(END * FPS_UNIT) + 1))
ap.add_argument("--font", default="/usr/share/fonts/opentype/inter/Inter-Medium.otf")
ap.add_argument("--skip-existing", action="store_true")


# ---------------------------------------------------------------- time
def clamp(x):
    return min(max(x, 0.0), 1.0)


def ease(t, a, b):
    """0 before a, 1 after b, slow at both ends."""
    x = clamp((t - a) / (b - a))
    return x * x * x * (x * (6 * x - 15) + 10)


def settle(t, a, b):
    """0 before a, 1 after b, fast start and a long soft landing."""
    return 1 - (1 - clamp((t - a) / (b - a))) ** 4


def track(keys, t):
    """Smooth curve through (time, value...) keys that never overshoots (monotone cubic)."""
    ts = [k[0] for k in keys]
    if t <= ts[0]:
        return list(keys[0][1:])
    if t >= ts[-1]:
        return list(keys[-1][1:])
    i = max(j for j in range(len(ts) - 1) if ts[j] <= t)
    h = ts[i + 1] - ts[i]
    s = (t - ts[i]) / h
    out = []
    for c in range(1, len(keys[0])):
        v = [k[c] for k in keys]

        def slope(j):
            if j == 0 or j == len(v) - 1:
                return 0.0
            d0 = (v[j] - v[j - 1]) / (ts[j] - ts[j - 1])
            d1 = (v[j + 1] - v[j]) / (ts[j + 1] - ts[j])
            return 0.0 if d0 * d1 <= 0 else 2 * d0 * d1 / (d0 + d1)

        m0, m1 = slope(i) * h, slope(i + 1) * h
        out.append((2 * s**3 - 3 * s**2 + 1) * v[i] + (s**3 - 2 * s**2 + s) * m0
                   + (-2 * s**3 + 3 * s**2) * v[i + 1] + (s**3 - s**2) * m1)
    return out


# ---------------------------------------------------------------- materials
def mat(name, color=(0, 0, 0), metal=0.0, rough=0.5, coat=0.0, coat_rough=0.03, trans=0.0, ior=1.45,
        emit=None, power=0.0, grain=0.0, grain_scale=60.0):
    m = bpy.data.materials.new("film_" + name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    for k, v in {"Base Color": (*color, 1), "Metallic": metal, "Roughness": rough, "Coat Weight": coat,
                 "Coat Roughness": coat_rough, "Transmission Weight": trans, "IOR": ior}.items():
        p.inputs[k].default_value = v
    if emit:
        p.inputs["Emission Color"].default_value = (*emit, 1)
        p.inputs["Emission Strength"].default_value = power
    if grain:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = grain_scale
        n.inputs["Detail"].default_value = 3
        b = nt.nodes.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = grain
        b.inputs["Distance"].default_value = 0.002
        nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
        nt.links.new(n.outputs["Fac"], b.inputs["Height"])
        nt.links.new(b.outputs["Normal"], p.inputs["Normal"])
    return m


def sensing_material():
    """Dark film with fine gold particles, as in the brochure renders of NanoX."""
    m = mat("sensing", (0.03, 0.03, 0.036), rough=0.32, coat=0.4)
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    vo = nt.nodes.new("ShaderNodeTexVoronoi")
    vo.inputs["Scale"].default_value = 62
    nt.links.new(tc.outputs["Object"], vo.inputs["Vector"])
    size = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(vo.outputs["Color"], size.inputs["Color"])
    lim = nt.nodes.new("ShaderNodeMath")
    lim.operation = "MULTIPLY"
    lim.inputs[1].default_value = 0.36
    nt.links.new(size.outputs["Red"], lim.inputs[0])
    dot = nt.nodes.new("ShaderNodeMath")
    dot.operation = "LESS_THAN"
    nt.links.new(vo.outputs["Distance"], dot.inputs[0])
    nt.links.new(lim.outputs[0], dot.inputs[1])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs[6].default_value = (0.03, 0.03, 0.036, 1)
    mix.inputs[7].default_value = (1.0, 0.68, 0.28, 1)
    nt.links.new(dot.outputs[0], mix.inputs["Factor"])
    nt.links.new(mix.outputs[2], p.inputs["Base Color"])
    nt.links.new(dot.outputs[0], p.inputs["Metallic"])
    return m


def materials():
    return {
        "case": mat("case", (0.16, 0.16, 0.172), metal=1, rough=0.34, grain=0.12, grain_scale=140),
        "plate": mat("plate", (0.006, 0.006, 0.007), rough=0.2, coat=1.0, coat_rough=0.07),
        "gold": mat("gold", (0.95, 0.66, 0.30), metal=1, rough=0.24, emit=GOLD, power=0.22),
        "button": mat("button", (0.022, 0.022, 0.024), metal=0.6, rough=0.34),
        "print": mat("print", (0.62, 0.62, 0.60), rough=0.55),
        "guide": mat("guide", (0.012, 0.012, 0.013), rough=0.5),
        "lamp": mat("lamp", (0.85, 0.9, 0.95), rough=0.15, trans=0.9, ior=1.5),
        "door": mat("door", (0.13, 0.13, 0.14), metal=1, rough=0.38),
        "shelf": mat("shelf", (0.06, 0.06, 0.066), rough=0.42, coat=0.2, coat_rough=0.3),
        "pack": mat("pack", (0.42, 0.42, 0.44), metal=0.95, rough=0.3, grain=0.25, grain_scale=9),
        "label": mat("label", (0.014, 0.014, 0.016), rough=0.38, coat=0.3),
        "board": mat("board", (0.008, 0.009, 0.010), rough=0.42, coat=0.25, coat_rough=0.3),
        "cover": mat("cover", (0.30, 0.30, 0.32), metal=1, rough=0.28, grain=0.1, grain_scale=120),
        "ceramic": mat("ceramic", (0.88, 0.86, 0.81), rough=0.45, coat=0.15, coat_rough=0.4),
        "ink": mat("ink", (0.008, 0.008, 0.009), rough=0.34, coat=0.4, coat_rough=0.2),
        "carbon": mat("carbon", (0.028, 0.028, 0.031), rough=0.6, grain=0.5, grain_scale=60),
        "silver": mat("silver", (0.80, 0.80, 0.82), metal=1, rough=0.34, grain=0.35, grain_scale=60),
        "contact": mat("contact", (0.95, 0.66, 0.30), metal=1, rough=0.22),
        "goldprint": mat("goldprint", (0.95, 0.66, 0.30), metal=1, rough=0.3, emit=GOLD, power=0.12),
        "greyprint": mat("greyprint", (0.42, 0.41, 0.39), rough=0.5),
        "sensing": sensing_material(),
        "water": mat("water", (1, 1, 1), rough=0.0, trans=1.0, ior=1.333),
        "titanium": mat("titanium", (0.30, 0.29, 0.28), metal=1, rough=0.3),
        "glass": mat("glass", (0.002, 0.002, 0.002), rough=0.04, coat=1),
    }


# ---------------------------------------------------------------- parts
class Part:
    """An empty that carries the meshes of one part; `move` places it relative to its seat."""

    def __init__(self, name, objs, parent=None):
        self.e = bpy.data.objects.new(name, None)
        bpy.context.collection.objects.link(self.e)
        self.e.parent = parent
        for o in objs:
            o.parent = self.e

    def move(self, x=0.0, y=0.0, z=0.0):
        self.e.location = (x, y, z)

    def show(self, on):
        for o in self.e.children_recursive:
            o.hide_render = not on


def stl(path, material):
    bpy.ops.wm.stl_import(filepath=path, global_scale=MM)
    o = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    models.weld(o)
    models.smooth(o, 30)
    o.data.materials.clear()
    o.data.materials.append(material)
    for v in o.data.vertices:
        v.co.z -= 1.28  # origin at the middle of the case
    return o


def slab(w, h, t, r, z, material, bevel=0.02, x=0.0, y=0.0, n=16):
    """Rounded plate, centred on (x, y), from z up."""
    pts = [(px * MM, py * MM) for px, py in models.rrect(-w / 2 + x, -h / 2 + y, w / 2 + x, h / 2 + y, r, n)]
    k = len(pts)
    me = bpy.data.meshes.new("slab")
    verts = [(a, b, z * MM) for a, b in pts] + [(a, b, (z + t) * MM) for a, b in pts]
    faces = [tuple(reversed(range(k))), tuple(range(k, 2 * k))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new("slab", me)
    bpy.context.collection.objects.link(o)
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method = bevel * MM, 5, "ANGLE"
        o = models.apply_modifiers(o)
    models.smooth(o, 30)
    o.data.materials.clear()
    o.data.materials.append(material)
    return o


def ring(r0, r1, t, x, y, z, material):
    n = 64
    circ = lambda r: [(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
    a, b = circ(r0), circ(r1)
    verts = [(px * MM, py * MM, zz * MM) for zz in (z, z + t) for c in (a, b) for px, py in c]
    f = []
    for i in range(n):
        j = (i + 1) % n
        f += [(i, j, n + j, n + i), (2 * n + i, 3 * n + i, 3 * n + j, 2 * n + j), (n + i, n + j, 3 * n + j, 3 * n + i), (i, 2 * n + i, 2 * n + j, j)]
    me = bpy.data.meshes.new("ring")
    me.from_pydata(verts, [], f)
    o = bpy.data.objects.new("ring", me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(material)
    return o


def disc(r, x, y, z, material):
    bpy.ops.mesh.primitive_circle_add(vertices=48, radius=r * MM, fill_type="NGON", location=(x * MM, y * MM, z * MM))
    o = bpy.context.object
    o.data.materials.append(material)
    return o


class Drop:
    """A drop that falls, lands on the sensing window and spreads: a sphere cut by the strip,
    always with the same volume, described only by its contact angle."""
    VOLUME = 19.0  # mm3
    N, M = 96, 40

    def __init__(self, material):
        verts = [(0.0, 0.0, 0.0)] * (self.N * self.M + 2)
        faces = []
        for j in range(self.M - 1):
            for i in range(self.N):
                k = (i + 1) % self.N
                faces.append((j * self.N + i, j * self.N + k, (j + 1) * self.N + k, (j + 1) * self.N + i))
        a, b = self.N * self.M, self.N * self.M + 1
        for i in range(self.N):
            k = (i + 1) % self.N
            faces += [(a, k, i), (b, (self.M - 1) * self.N + i, (self.M - 1) * self.N + k)]
        me = bpy.data.meshes.new("drop")
        me.from_pydata(verts, [], faces)
        self.o = bpy.data.objects.new("drop", me)
        bpy.context.collection.objects.link(self.o)
        me.materials.append(material)
        for p in me.polygons:
            p.use_smooth = True

    def shape(self, angle, stretch=1.0):
        th = math.radians(angle)
        c = math.cos(th)
        r = (3 * self.VOLUME / (math.pi * (2 + c) * (1 - c) ** 2)) ** (1 / 3)
        v = []
        for j in range(self.M):
            a = th * (1 - j / self.M) if j else th
            rr, z = r * math.sin(a), r * (math.cos(a) - c)
            for i in range(self.N):
                p = 2 * math.pi * i / self.N
                v += [rr * math.cos(p) * MM / math.sqrt(stretch), rr * math.sin(p) * MM / math.sqrt(stretch), z * MM * stretch]
        v += [0, 0, 0, 0, 0, r * (1 - c) * MM * stretch]
        self.o.data.vertices.foreach_set("co", v)
        self.o.data.update()


# ---------------------------------------------------------------- light
def area(name, loc, target, w, h, energy, color=(1, 1, 1)):
    l = bpy.data.lights.new(name, "AREA")
    l.shape, l.size, l.size_y, l.energy, l.color = "RECTANGLE", w, h, energy, color
    # brightest in the middle and gone at the edges, so that its reflection has no hard border
    l.use_nodes = True
    nt = l.node_tree
    geo, xyz, mul = nt.nodes.new("ShaderNodeNewGeometry"), nt.nodes.new("ShaderNodeSeparateXYZ"), nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    nt.links.new(geo.outputs["Parametric"], xyz.inputs[0])
    for i in range(2):
        p, k = nt.nodes.new("ShaderNodeMath"), nt.nodes.new("ShaderNodeMapRange")
        p.operation, p.inputs[1].default_value = "PINGPONG", 0.5
        k.interpolation_type, k.inputs["From Max"].default_value = "SMOOTHSTEP", 0.42
        nt.links.new(xyz.outputs[i], p.inputs[0])
        nt.links.new(p.outputs[0], k.inputs["Value"])
        nt.links.new(k.outputs["Result"], mul.inputs[i])
    nt.links.new(mul.outputs[0], nt.nodes["Emission"].inputs["Strength"])
    o = bpy.data.objects.new(name, l)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = False
    return o


# ---------------------------------------------------------------- the film
# time, azimuth, elevation, distance, target x/y/z, roll. Azimuth 0 looks from -Y, 90 from +X.
CAMERA = [
    (0.00, -36, 22, 44.5, 0.0, 0.0, 0.25, 17),
    (0.45, -29, 23, 43.5, 0.0, 0.0, 0.20, 15),
    (0.85, -8, 28, 41.0, 0.0, 0.0, 0.90, 7),
    (1.20, 8, 32, 33.0, 0.0, 0.0, 0.0, 0),
    (1.60, 16, 35, 30.5, 0.0, 0.0, 0.0, 0),
    (2.10, 24, 54, 27.0, 0.0, 0.0, 0.4, -8),
    (2.45, 34, 52, 27.5, 0.0, 0.2, 0.4, -6),
    (3.05, 128, 34, 33.0, 0.0, 1.8, 0.1, 0),
    (3.40, 139, 33, 30.0, 0.0, 2.4, 0.1, 0),
    (3.95, 150, 34, 12.0, 0.0, 5.7, 0.9, 0),
    (4.40, 161, 38, 10.8, 0.0, 5.9, 0.9, 0),
    (5.00, 203, 40, 38.0, 0.0, 1.6, 0.0, 0),
    (5.65, 212, 38, 53.0, -3.0, -0.9, 0.0, 0),
    (7.00, 219, 37, 53.0, -2.8, -1.1, 0.0, 0),
]
LENS = 80
# part: seat offset in the opened view (x, y, z), when it starts and ends its way home
OPEN = {
    "cap": (0, 0, 7.9, 0.66, 1.16),
    "plate": (0, 0, 5.9, 0.72, 1.12),
    "pipe": (0, 0, 4.5, 0.64, 1.04),
    "guide": (0, 2.4, 2.3, 0.60, 1.00),
    "board": (0, 0, 2.5, 0.54, 0.96),
    "shelf": (0, 0, 1.2, 0.48, 0.90),
    "tub": (0, 0, -1.6, 0.40, 0.80),
    "pack": (0, 0, -4.4, 0.44, 0.86),
    "door": (0, 0, -6.2, 0.50, 0.92),
}
LAND = 3.86  # the drop touches the strip


class Film:
    def __init__(self, a):
        self.a = a
        bpy.ops.wm.read_factory_settings(use_empty=True)
        models.FONT = a.font
        s = self.s = bpy.context.scene
        s.render.engine = "CYCLES"
        c = s.cycles
        c.device, c.samples, c.use_adaptive_sampling, c.adaptive_threshold = "CPU", a.samples, True, 0.02
        c.use_denoising, c.denoiser, c.denoising_input_passes = True, "OPENIMAGEDENOISE", "RGB_ALBEDO_NORMAL"
        c.max_bounces, c.transmission_bounces, c.glossy_bounces, c.diffuse_bounces = 8, 8, 4, 2
        c.caustics_reflective = c.caustics_refractive = False
        c.sample_clamp_indirect = 6
        s.render.use_persistent_data = True
        s.render.resolution_x = s.render.resolution_y = a.size
        s.render.image_settings.file_format = "PNG"
        s.render.image_settings.compression = 20
        s.view_settings.view_transform, s.view_settings.look = "AgX", "AgX - Medium High Contrast"
        w = bpy.data.worlds.new("black")
        s.world = w
        w.use_nodes = True
        self.room(w.node_tree)
        self.m = materials()
        self.build()
        self.light()
        cam = bpy.data.cameras.new("cam")
        cam.lens, cam.clip_start, cam.clip_end = LENS, 0.1, 500
        cam.dof.use_dof = True
        self.cam = bpy.data.objects.new("cam", cam)
        bpy.context.collection.objects.link(self.cam)
        s.camera = self.cam

    def room(self, nt):
        """Black to the camera; to the product, a dark room with a faintly glowing floor."""
        n, bg = nt.nodes.new, nt.nodes["Background"]
        tc, xyz, k, ramp, path, inv, mul = (n("ShaderNodeTexCoord"), n("ShaderNodeSeparateXYZ"), n("ShaderNodeMapRange"),
                                            n("ShaderNodeValToRGB"), n("ShaderNodeLightPath"), n("ShaderNodeMath"), n("ShaderNodeMath"))
        k.inputs["From Min"].default_value, k.inputs["From Max"].default_value = -1, 1
        e = ramp.color_ramp.elements
        e[0].position, e[0].color = 0.0, (0.20, 0.195, 0.19, 1)
        e[1].position, e[1].color = 0.62, (0.035, 0.036, 0.04, 1)
        mid = e.new(0.42)
        mid.color = (0.15, 0.148, 0.15, 1)
        inv.operation, inv.inputs[0].default_value = "SUBTRACT", 1
        mul.operation, mul.inputs[1].default_value = "MULTIPLY", 1
        for a, b in ((tc.outputs["Generated"], xyz.inputs[0]), (xyz.outputs["Z"], k.inputs["Value"]), (k.outputs["Result"], ramp.inputs[0]),
                     (ramp.outputs[0], bg.inputs["Color"]), (path.outputs["Is Camera Ray"], inv.inputs[1]),
                     (inv.outputs[0], mul.inputs[0]), (mul.outputs[0], bg.inputs["Strength"])):
            nt.links.new(a, b)
        self.room_level = mul.inputs[1]

    # -- scene
    def build(self):
        m, cad = self.m, lambda n: os.path.join(self.a.cad, n + ".stl")
        lit = mat("lit", (0.9, 0.9, 0.9), rough=0.3, emit=(1.0, 0.93, 0.82), power=0)
        halo = mat("halo", (0.95, 0.66, 0.30), metal=1, rough=0.2, emit=(1.0, 0.62, 0.22), power=0)
        self.lit, self.halo = [], halo
        z = 25.62 - 12.8
        lamps = []
        for x in (-3.2, 0.0, 3.2):
            lm = lit.copy()
            self.lit.append(lm)
            lamps.append(disc(0.82, x, 31.55, z, lm))
        # plain board: gold-ringed corners, the strip socket, and a cover over the electronics
        board = [slab(54.5, 87, 1.6, 4, 14.0 - 12.8, m["board"], 0.15)]
        for x in (-23.4, 23.4):
            for y in (-39.6, 39.6):
                board.append(ring(1.6, 2.9, 0.06, x, y, 15.6 - 12.8, m["contact"]))
        board.append(slab(13.2, 6.6, 4.4, 0.6, 15.6 - 12.8, m["guide"], 0.2, y=39.2))
        for x in (-2.54, 0, 2.54):
            board.append(slab(1.1, 3.4, 0.12, 0.3, 20.0 - 12.8, m["contact"], 0.03, x=x, y=38.4))
        board.append(slab(43, 56, 2.0, 3, 15.6 - 12.8, m["cover"], 0.35, y=-3))
        pack = stl(cad("pack"), m["pack"])
        label = slab(26, 34, 0.05, 2, 8.32 - 12.8, m["label"], 0, y=13.4)
        self.parts = {
            "tub": Part("tub", [stl(cad("tub"), m["case"]), stl(cad("probe_port"), m["guide"])]),
            "plate": Part("plate", [stl(cad("front_plate"), m["plate"]), stl(cad("front_emblem"), m["gold"]),
                                    stl(cad("front_graphics"), m["print"]), stl(cad("button_ring"), halo), *lamps]),
            "cap": Part("cap", [stl(cad("button_cap"), m["button"])]),
            "pipe": Part("pipe", [stl(cad("light_pipe"), m["lamp"])]),
            "guide": Part("guide", [stl(cad("strip_guide"), m["guide"])]),
            "board": Part("board", board),
            "shelf": Part("shelf", [stl(cad("battery_shelf"), m["shelf"])]),
            "pack": Part("pack", [pack, label]),
            "door": Part("door", [stl(cad("battery_door"), m["door"])]),
        }
        # the strip, turned so that its contacts (its -Y end) go in at the +Y end of the case
        before = set(bpy.data.objects)
        models.nanox_parts()
        new = [o for o in bpy.data.objects if o not in before]
        for o in new:
            o.data.materials[0] = m[o.data.materials[0].name.split(".")[0]]
        # the name reads from the end that stays outside
        for o in [o for o in new if o.name.startswith(("goldprint", "greyprint"))]:
            o.data.transform(o.matrix_world)
            o.matrix_world = Matrix.Rotation(math.pi, 4, "Z") @ Matrix.Translation((0.05, 0.75, 0))
        self.strip = Part("strip", new)
        self.drop = Drop(m["water"])
        self.drop.o.parent = self.strip.e
        self.phone = self.build_phone()

    def build_phone(self):
        m = self.m
        w, h, t, r = 71.0, 147.0, 7.9, 11.5
        frame = slab(w, h, t, r, -t / 2, m["titanium"], 1.7, n=24)
        front = slab(w - 2.6, h - 2.6, 0.12, r - 1.3, t / 2 - 0.02, m["glass"], 0.04, n=24)
        # screen: a rounded sheet with the app on it
        sw, sh = 66.6, 142.6
        pts = models.rrect(-sw / 2, -sh / 2, sw / 2, sh / 2, 9.4, 24)
        me = bpy.data.meshes.new("screen")
        me.from_pydata([(x * MM, y * MM, (t / 2 + 0.13) * MM) for x, y in pts], [], [tuple(range(len(pts)))])
        uv = me.uv_layers.new()
        for l in me.loops:
            x, y = pts[l.vertex_index]
            uv.data[l.index].uv = (x / sw + 0.5, y / sh + 0.5)
        scr = bpy.data.objects.new("screen", me)
        bpy.context.collection.objects.link(scr)
        sm = mat("screen", (0, 0, 0), rough=0.05)
        nt = sm.node_tree
        self.tex = nt.nodes.new("ShaderNodeTexImage")
        self.tex.interpolation = "Cubic"
        p = nt.nodes["Principled BSDF"]
        nt.links.new(self.tex.outputs["Color"], p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = 1.9
        p.inputs["Specular IOR Level"].default_value = 0.12
        me.materials.append(sm)
        self.screens = {}
        return Part("phone", [frame, front, scr])

    def light(self):
        # big soft boxes: their reflections draw the shape of a black object on black.
        # They turn with the camera, so that the edges are lit from every side it goes to.
        self.lights = {
            "top": area("top", (-5, 9, 26), (0, 0, 0), 24, 24, 4200, (1.0, 0.98, 0.95)),
            "left": area("left", (-27, 2, 6), (0, 0, 0), 12, 34, 7000, (1.0, 0.95, 0.88)),
            "right": area("right", (27, 6, 3), (0, 0, 0), 12, 34, 6000, (0.92, 0.95, 1.0)),
            "back": area("back", (4, 32, 13), (0, 0, 0), 40, 9, 7000, (1.0, 0.90, 0.76)),
            "front": area("front", (-9, -30, 6), (0, 0, 0), 20, 14, 2600, (1.0, 0.97, 0.94)),
            "low": area("low", (6, -20, -20), (0, 0, 0), 22, 22, 2600, (1.0, 0.95, 0.90)),
        }
        self.rig = bpy.data.objects.new("rig", None)
        bpy.context.collection.objects.link(self.rig)
        for l in self.lights.values():
            l.parent = self.rig
        # a small window over the strip, for the glint in the drop
        self.glint = area("glint", (-3.5, 9.5, 8.5), (0, 6.2, 0.4), 4.5, 4.5, 0, (1.0, 0.97, 0.93))
        self.energy = {k: l.data.energy for k, l in self.lights.items()}

    # -- one moment of the film
    def eye(self, t):
        az, el, dist, x, y, z, _ = track(CAMERA, t)
        a, e = math.radians(az), math.radians(el)
        target = Vector((x, y, z))
        return target + dist * Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))), target

    def pose(self, t):
        for name, (x, y, z, a, b) in OPEN.items():
            k = 1 - ease(t, a, b)
            breath = 0.12 * math.sin(2.2 * t) * k * (z / 7.9)
            self.parts[name].move(x * k, y * k, z * k + breath)
        # power on: the button is pressed, its ring and the three lamps come up one after another
        press = ease(t, 1.72, 1.84) - ease(t, 1.86, 2.0)
        self.parts["cap"].e.location.z -= 0.05 * press
        on = ease(t, 1.84, 2.1)
        run = ease(t, 4.35, 4.6) * (1 - ease(t, 6.0, 6.3))  # breathing while it measures
        pulse = 0.5 + 0.5 * math.cos(2 * math.pi * (t - 4.4) / 0.4)
        self.halo.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = on * (5.0 - 3.6 * run * pulse)
        for i, lm in enumerate(self.lit):
            k = ease(t, 1.98 + 0.09 * i, 2.14 + 0.09 * i)
            lm.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 9.0 * k
        dim = 1 - 0.55 * (ease(t, 1.62, 1.86) - ease(t, 2.4, 2.8))  # the room darkens for the lights
        for k, l in self.lights.items():
            l.data.energy = self.energy[k] * dim
        # where the front plate mirrors the light behind it, hold that light down to keep the emblem readable
        self.lights["back"].data.energy *= track([(0.5, 0.16), (1.2, 1.0), (3.2, 0.8), (3.9, 0.22), (4.4, 0.22), (5.0, 1.0)], t)[0]
        self.lights["top"].data.energy *= track([(0.5, 0.42), (1.2, 1.0), (3.4, 1.0), (3.9, 1.5), (4.4, 1.5), (5.0, 1.0)], t)[0]
        self.lights["front"].data.energy *= track([(3.4, 1.0), (3.9, 2.4), (4.4, 2.4), (5.0, 1.0)], t)[0]
        self.glint.data.energy = 420 * track([(3.3, 0.0), (3.9, 1.0), (4.4, 1.0), (4.9, 0.0)], t)[0]
        self.room_level.default_value = dim
        # strip: comes in along the axis of the slot; home is 9.7 mm inside
        home = 4.61 + 3.4 / 2 - 0.97
        away = 1 - settle(t, 2.62, 3.22)
        self.strip.show(t > 2.5)
        self.strip.e.location = (0, home + 13.0 * away, 1.65 - 1.28 - 0.0 + 2.4 * away ** 2)
        self.strip.e.rotation_euler = (math.radians(-16) * away, math.radians(24) * away, 0)
        # drop
        d = self.drop.o
        d.hide_render = not (3.5 < t)
        if t < LAND:
            u = clamp((t - 3.5) / (LAND - 3.5))
            h = 6.5 * (1 - u * u)
            self.drop.shape(178, 1.10)
        else:
            h = 0
            u = (t - LAND) / 0.34
            spread = 1 - math.exp(-4.2 * u) * math.cos(9.0 * u)
            self.drop.shape(172 + (44 - 172) * spread)
        d.location = (0, 1.0, 0.0535 + h)
        # phone: rises beside the reader and faces the camera of the last shot
        self.place_phone(t)
        # camera
        eye, target = self.eye(t)
        self.rig.rotation_euler.z = math.radians(track(CAMERA, t)[0])
        self.cam.location = eye
        look = (target - eye).to_track_quat("-Z", "Y") @ Quaternion((0, 0, 1), math.radians(track(CAMERA, t)[6]))
        self.cam.rotation_euler = look.to_euler()
        focus = target
        if t > 5.2:
            k = ease(t, 5.2, 5.6)
            focus = target.lerp(self.phone.e.matrix_world.translation, k)
        self.cam.data.dof.focus_distance = max((focus - eye).dot((target - eye).normalized()), 0.5)
        self.cam.data.dof.aperture_fstop = track([(0, 0.9), (3.4, 0.7), (3.95, 0.42), (4.4, 0.42), (5.0, 0.8), (7.0, 0.8)], t)[0]

    def place_phone(self, t):
        up = settle(t, 5.15, 5.85)
        self.phone.show(t > 5.14)
        eye, target = self.eye(max(t, 5.65))
        view = (target - eye).to_track_quat("-Z", "Y").to_matrix().to_4x4()
        view.translation = eye
        front = ease(t, 6.05, 6.55)  # comes to the middle for the result
        x = 4.6 * (1 - front) + 4.0 * front
        dist = 45 * (1 - front) + 42 * front
        tilt = Matrix.Rotation(math.radians(-20 * (1 - front) - 6 * front), 4, "Y") @ Matrix.Rotation(math.radians(-6), 4, "X")
        self.phone.e.matrix_world = view @ Matrix.Translation((x, -20 * (1 - up), -dist)) @ tilt
        # which screen
        n = len([f for f in os.listdir(self.a.screens) if f.endswith(".png")])
        i = round(clamp((t - 5.5) / (6.85 - 5.5)) * (n - 1))
        if i not in self.screens:
            self.screens[i] = bpy.data.images.load(os.path.join(self.a.screens, "%03d.png" % i))
        self.tex.image = self.screens[i]

    def render(self, frame):
        path = os.path.join(self.a.out, "%04d.png" % frame)
        if self.a.skip_existing and os.path.exists(path):
            return
        self.pose(frame / FPS_UNIT)
        self.s.cycles.seed = 7
        self.s.render.filepath = path
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    film = Film(args)
    frames = []
    for piece in args.frames.split(","):
        n = [int(x) for x in piece.split(":")]
        frames += [n[0]] if len(n) == 1 else range(*n)
    for f in frames:
        film.render(f)
