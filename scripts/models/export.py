"""The NanoX strip, for the sensor catalogue and for the homepage film (scripts/film).

34 x 10 mm, three printed electrodes: the strip of the brochure renders, rebuilt here with the
same dimensions.

Usage (Python 3.13, `pip install bpy`):
    python scripts/models/export.py <font.ttf|otf> <out dir> <front_emblem.stl>
(front_emblem.stl is the logo as printed on the reader, from the AnalyteX enclosure kit)
then compress the file (see scripts/models/README.md).

Units: 1 = 10 mm. Z is the front face, Y the strip end; the strip's own origin is its centre.
"""
import math
import os
import sys

import bpy

FONT, OUT, EMBLEM = (sys.argv[1:] + [""] * 3)[:3]
MM = 0.1
STRIP_T = 0.5  # substrate thickness, mm


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name):
    """A placeholder; every name gets its own colour so that the optimiser does not merge two materials."""
    m = bpy.data.materials.get(name)
    if not m:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        k = len(bpy.data.materials) / 20
        m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (k, 1 - k, k / 2, 1)
    return m


def smooth(o, angle):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))


def finish(o, name, angle=30):
    o.name = name
    o.data.materials.clear()
    o.data.materials.append(material(name))
    smooth(o, angle)
    return o


def weld(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.0002)
    bpy.ops.object.mode_set(mode="OBJECT")


def apply_modifiers(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target="MESH")
    return bpy.context.object


def join(name):
    objs = [o for o in bpy.data.objects if o.type == "MESH" and o.data.materials and o.data.materials[0].name == name]
    if not objs:
        return
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    bpy.context.object.name = name


def export(path):
    for m in list(bpy.data.materials):
        if m.users:
            join(m.name)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_yup=False, export_materials="EXPORT", export_apply=True)
    print("wrote", path, os.path.getsize(path))


# ---- NanoX, drawn in the render scene's frame (x along the strip, contacts at +x), then turned
def turn(x, y):
    return (y * MM, -x * MM)


def prism(points, z0, h, name, bevel=0.0):
    pts = [turn(*p) for p in points]
    if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1])) < 0:
        pts.reverse()
    n = len(pts)
    verts = [(x, y, z0 * MM) for x, y in pts] + [(x, y, (z0 + h) * MM) for x, y in pts]
    faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    faces += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if bevel:
        b = o.modifiers.new("bevel", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit = bevel * MM, 3, "ANGLE", math.radians(50)
        o = apply_modifiers(o)
    return finish(o, name)


def arc(cx, r, a0, a1, n):
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def rrect(x0, y0, x1, y1, r, n=10):
    pts = []
    for cx, cy, a in ((x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180), (x1 - r, y0 + r, 270)):
        pts += [(cx + r * math.cos(math.radians(a + 90 * i / n)), cy + r * math.sin(math.radians(a + 90 * i / n))) for i in range(n + 1)]
    return pts


def ring_sector(cx, r0, r1, a0, a1, n=72):
    a0, a1 = math.radians(a0), math.radians(a1)
    return arc(cx, r1, a0, a1, n) + arc(cx, r0, a0, a1, n)[::-1]


def text(body, size, x, y, z, name, spacing=1.0):
    bpy.ops.object.text_add()
    o = bpy.context.object
    o.data.body, o.data.size, o.data.font = body, size * MM, bpy.data.fonts.load(FONT)
    o.data.space_character, o.data.resolution_u = spacing, 6
    o.rotation_euler = (0, 0, -math.pi / 2)
    o.location = (*turn(x, y), z * MM)
    bpy.ops.object.convert(target="MESH")
    return finish(bpy.context.object, name)


def nanox_parts():
    """The strip as joined objects, one per material name."""
    t, cx = STRIP_T, -10
    prism(rrect(-17, -5, 17, 5, 0.6), 0, t, "ceramic", bevel=0.12)
    prism(arc(cx, 2.0, 0, 2 * math.pi * 95 / 96, 95), t, 0.045, "sensing", bevel=0.015)
    prism(ring_sector(cx, 2.55, 3.35, 40, 250), t, 0.035, "carbon")
    prism(ring_sector(cx, 2.55, 3.35, 268, 322), t, 0.035, "silver")
    prism([(cx + 1.8, -0.3), (12, -0.3), (12, 0.3), (cx + 1.8, 0.3)], t, 0.02, "silver")
    prism([(cx + 2.0, 2.3), (cx + 3.2, 3.0), (12, 3.0), (12, 3.6), (cx + 3.0, 3.6), (cx + 1.6, 2.75)], t, 0.02, "silver")
    prism([(cx + 1.6, -2.75), (cx + 3.0, -3.6), (12, -3.6), (12, -3.0), (cx + 3.2, -3.0), (cx + 2.0, -2.3)], t, 0.02, "silver")
    for y in (-3.3, 0, 3.3):
        prism(rrect(12.5, y - 1.1, 16.4, y + 1.1, 0.2), t, 0.03, "contact")
        prism([(11.0, y - 0.3), (12.7, y - 0.3), (12.7, y + 0.3), (11.0, y + 0.3)], t, 0.021, "silver")
    # black insulating print with the round sample window
    ins = prism(rrect(-15.8, -4.3, 11.3, 4.3, 0.5), t, 0.06, "ink")
    hole = prism(arc(cx, 4.0, 0, 2 * math.pi * 127 / 128, 127), t - 0.2, 0.6, "cutter")
    b = ins.modifiers.new("window", "BOOLEAN")
    b.object, b.operation = hole, "DIFFERENCE"
    finish(apply_modifiers(ins), "ink")
    bpy.data.objects.remove(hole)
    text("NanoX", 2.1, 0.2, -0.45, t + 0.064, "goldprint")
    text("VIDYUTHLABS", 0.62, 0.25, -1.75, t + 0.064, "greyprint", spacing=1.6)


def turn_over(o):
    """From the front face to the back: half a turn about the strip's long axis."""
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.rotation_euler = (0, math.pi, 0)
    o.location = (0, 0, STRIP_T * MM)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def nanox_back():
    """The maker's side: the logo and the name, in gold on the same black print as the front."""
    t = STRIP_T
    turn_over(prism(rrect(-15.8, -4.3, 15.8, 4.3, 0.5), t, 0.04, "ink"))
    bpy.ops.wm.stl_import(filepath=EMBLEM)
    logo = bpy.context.object
    low = [min(v.co[i] for v in logo.data.vertices) for i in range(3)]
    high = [max(v.co[i] for v in logo.data.vertices) for i in range(3)]
    size = 6.2 * MM / max(high[0] - low[0], high[1] - low[1])
    x, y = turn(-10.6, 0)
    logo.scale = (size, size, 0.02 * MM / (high[2] - low[2]))
    for v in logo.data.vertices:
        v.co = [v.co[i] - (low[i] + high[i]) / 2 for i in range(3)]
    logo.rotation_euler = (0, 0, -math.pi / 2)
    logo.location = (x, y, (t + 0.05) * MM)
    turn_over(finish(logo, "goldprint"))
    turn_over(text("VidyuthLabs", 3.3, -5.9, -0.75, t + 0.044, "goldprint"))
    turn_over(text("vidyuthlabs.com", 1.0, -5.75, -2.6, t + 0.044, "greyprint", spacing=1.15))


def nanox():
    reset()
    nanox_parts()
    nanox_back()
    export(os.path.join(OUT, "nanox.glb"))


if __name__ == "__main__":
    nanox()
