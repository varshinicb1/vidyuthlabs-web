"""The real-world stills of the homepage: AnalyteX beside water, soil, food and fish, and a row of
NanoX strips. Same product model as film.py, in scenes built from CC0 assets (fetch_assets.py).

    python scripts/film/uses.py <cad dir> <screens dir> <out dir> --assets <assets dir>
        [--scenes water,soil,food,fish,strips] [--width 1600] [--samples 80]
"""
import math
import os
import random

import bpy
from mathutils import Matrix, Vector, noise

import film as base

mat = base.mat
M = 100.0  # one metre of an asset, in the film's units of 10 mm


class Still(base.Film):
    def __init__(self, a, name):
        super().__init__(a)
        self.assets = a.assets
        random.seed(5)
        for l in list(self.lights.values()) + [self.glint]:
            l.hide_render = True
        self.pose(4.42)
        self.phone.show(False)
        self.kit = bpy.data.objects.new("kit", None)
        bpy.context.collection.objects.link(self.kit)
        for p in list(self.parts.values()) + [self.strip]:
            p.e.parent = self.kit
        self.halo.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 3.0
        for lm in self.lit:
            lm.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 5.0
        self.s.render.resolution_x, self.s.render.resolution_y = a.size, a.size * 3 // 4
        self.s.cycles.max_bounces = self.s.cycles.transmission_bounces = 10
        self.s.cycles.adaptive_threshold = 0.012
        getattr(self, name)()

    # -- helpers
    def place(self, x, y, turn, z=0.0, tilt=0.0):
        """The reader on a surface at height z, turned about its middle."""
        self.kit.matrix_world = Matrix.Translation((x, y, z + 1.281)) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Rotation(math.radians(tilt), 4, "X")

    def look(self, eye, target, lens=60, stop=2.8, focus=None):
        eye, target = Vector(eye), Vector(target)
        self.cam.location = eye
        self.cam.rotation_euler = (target - eye).to_track_quat("-Z", "Y").to_euler()
        c = self.cam.data
        c.lens, c.clip_end = lens, 5000
        # the scene is ten times life-size in Blender's metres: scale the f-stop to match a real lens
        c.dof.focus_distance = (Vector(focus or target) - eye).dot((target - eye).normalized())
        c.dof.aperture_fstop = stop / 10

    def sky(self, name, turn=0.0, strength=1.0, mirrored=1.0):
        """A photographed sky. `mirrored` dims it in reflections, so a glossy front stays black."""
        nt = self.s.world.node_tree
        nt.nodes.clear()
        n = nt.nodes.new
        out, bg, img, mp, tc = n("ShaderNodeOutputWorld"), n("ShaderNodeBackground"), n("ShaderNodeTexEnvironment"), n("ShaderNodeMapping"), n("ShaderNodeTexCoord")
        img.image = bpy.data.images.load(os.path.join(self.assets, name, name + ".hdr"))
        mp.inputs["Rotation"].default_value = (0, 0, math.radians(turn))
        path, level = n("ShaderNodeLightPath"), n("ShaderNodeMapRange")
        level.inputs["To Min"].default_value, level.inputs["To Max"].default_value = strength, strength * mirrored
        nt.links.new(path.outputs["Is Glossy Ray"], level.inputs["Value"])
        nt.links.new(level.outputs["Result"], bg.inputs["Strength"])
        for a, b in ((tc.outputs["Generated"], mp.inputs["Vector"]), (mp.outputs[0], img.inputs[0]), (img.outputs[0], bg.inputs[0]), (bg.outputs[0], out.inputs[0])):
            nt.links.new(a, b)

    def sun(self, elevation, azimuth, strength, colour):
        """Low sunlight; azimuth 0 comes from behind the camera, 90 from the right."""
        l = bpy.data.lights.new("sun", "SUN")
        l.energy, l.color, l.angle = strength, colour, math.radians(1.6)
        o = bpy.data.objects.new("sun", l)
        bpy.context.collection.objects.link(o)
        e, a = math.radians(elevation), math.radians(azimuth)
        o.rotation_euler = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))).to_track_quat("Z", "Y").to_euler()

    def surface(self, name, size, repeat, z=0.0, bump=0.0, tint=None, rough=None, level=None):
        """A square of a scanned surface, `size` units wide, its texture repeating every `repeat` units."""
        d = os.path.join(self.assets, name)
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        nt = m.node_tree
        p, n = nt.nodes["Principled BSDF"], nt.nodes.new
        tc, mp = n("ShaderNodeTexCoord"), n("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (1 / repeat,) * 3
        nt.links.new(tc.outputs["Object"], mp.inputs[0])

        def tex(part, colour):
            t = n("ShaderNodeTexImage")
            t.image = bpy.data.images.load(os.path.join(d, part + ".jpg"))
            if not colour:
                t.image.colorspace_settings.name = "Non-Color"
            nt.links.new(mp.outputs[0], t.inputs[0])
            return t.outputs[0]

        colour = tex("Diffuse", True)
        if tint:
            mix = n("ShaderNodeMix")
            mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
            mix.inputs["Factor"].default_value, mix.inputs[7].default_value = 1, (*tint, 1)
            nt.links.new(colour, mix.inputs[6])
            colour = mix.outputs[2]
        nt.links.new(colour, p.inputs["Base Color"])
        if rough is None:
            nt.links.new(tex("Rough", False), p.inputs["Roughness"])
        else:
            p.inputs["Roughness"].default_value = rough
        nm = n("ShaderNodeNormalMap")
        nt.links.new(tex("nor_gl", False), nm.inputs["Color"])
        nt.links.new(nm.outputs[0], p.inputs["Normal"])
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=360 if bump else 1, y_subdivisions=360 if bump else 1, size=size, location=(0, 0, z))
        o = bpy.context.object
        o.data.materials.append(m)
        if bump:
            t = bpy.data.textures.new(name, "IMAGE")
            t.image = bpy.data.images.load(os.path.join(d, "Displacement.jpg"))
            t.image.colorspace_settings.name = "Non-Color"
            e = bpy.data.objects.new("uv", None)
            bpy.context.collection.objects.link(e)
            e.scale = (repeat / 2,) * 3
            e.location = (repeat / 2, repeat / 2, 0)
            mod = o.modifiers.new("d", "DISPLACE")
            mod.texture, mod.texture_coords, mod.texture_coords_object, mod.strength, mod.mid_level = t, "OBJECT", e, bump, 0.6
            for f in o.data.polygons:
                f.use_smooth = True
            if level:  # trodden flat where the reader lies
                x, y, r = level
                g = o.vertex_groups.new(name="d")
                for v in o.data.vertices:
                    g.add([v.index], 0.12 + 0.88 * base.ease(math.hypot(v.co.x - x, v.co.y - y), r, r * 2.2), "REPLACE")
                mod.vertex_group = "d"
        return o

    def load(self, name, x=0.0, y=0.0, z=0.0, turn=0.0, scale=1.0, pick=None, tilt=(0, 0)):
        """An asset standing on height z with its middle at (x, y); `pick` takes one object of a set."""
        before = set(bpy.data.objects)
        d = os.path.join(self.assets, name)
        file = name + (".glb" if os.path.exists(os.path.join(d, name + ".glb")) else ".gltf")
        bpy.ops.import_scene.gltf(filepath=os.path.join(d, file))
        new = [o for o in bpy.data.objects if o not in before]
        mesh = sorted((o for o in new if o.type == "MESH"), key=lambda o: o.name)
        if pick is not None:
            for o in mesh:
                if o is not mesh[pick % len(mesh)]:
                    bpy.data.objects.remove(o)
            mesh = [o for o in bpy.data.objects if o not in before and o.type == "MESH"]
        bpy.context.view_layer.update()
        pts = [o.matrix_world @ Vector(c) for o in mesh for c in o.bound_box]
        lo = Vector([min(p[i] for p in pts) for i in range(3)])
        hi = Vector([max(p[i] for p in pts) for i in range(3)])
        seat = Matrix.Translation((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z))
        root = bpy.data.objects.new(name, None)
        bpy.context.collection.objects.link(root)
        for o in mesh:
            w = o.matrix_world.copy()
            o.parent = root
            o.matrix_parent_inverse = Matrix.Identity(4)
            o.matrix_basis = seat @ w
        k = M * scale
        root.matrix_world = (Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, "Z") @ Matrix.Rotation(math.radians(tilt[0]), 4, "X")
                             @ Matrix.Rotation(math.radians(tilt[1]), 4, "Y") @ Matrix.Scale(k, 4))
        root["size"] = [round(v * k, 2) for v in (hi - lo)]
        print("ASSET", name, len(mesh), list(root["size"]), flush=True)
        return root

    def lathe(self, profile, material, x=0.0, y=0.0, z=0.0, n=128):
        """A turned body from (radius, height) points."""
        verts, faces, k = [], [], len(profile)
        for i in range(n):
            a = 2 * math.pi * i / n
            verts += [(r * math.cos(a), r * math.sin(a), h) for r, h in profile]
        for i in range(n):
            j = (i + 1) % n
            faces += [(i * k + p, j * k + p, j * k + p + 1, i * k + p + 1) for p in range(k - 1)]
        me = bpy.data.meshes.new("lathe")
        me.from_pydata(verts, [], faces)
        o = bpy.data.objects.new("lathe", me)
        bpy.context.collection.objects.link(o)
        o.location = (x, y, z)
        base.models.weld(o)
        base.models.smooth(o, 40)
        o.data.materials.append(material)
        return o

    def heap(self, x, y, z, r, h, colour, seed=0.0):
        """A heap of ground spice: a soft cone with small slides and grain."""
        n = 260
        verts, faces = [], []
        for j in range(n + 1):
            for i in range(n + 1):
                u, v = 2 * i / n - 1, 2 * j / n - 1
                d = min(math.hypot(u, v), 1.0)
                p = Vector((u * 2.2 + seed, v * 2.2, 0))
                top = h * (1 - d ** 1.35) + 0.10 * h * noise.noise(p * 1.4) + 0.02 * h * noise.noise(p * 6) + 0.035 * noise.noise(p * 26) + 0.03 * noise.noise(p * 60)
                verts.append((u * r, v * r, top if d < 1 else -0.3))
        for j in range(n):
            for i in range(n):
                q = j * (n + 1) + i
                if math.hypot(i + 0.5 - n / 2, j + 0.5 - n / 2) > n / 2:
                    continue
                faces.append((q, q + 1, q + n + 2, q + n + 1))
        me = bpy.data.meshes.new("heap")
        me.from_pydata(verts, [], faces)
        for f in me.polygons:
            f.use_smooth = True
        o = bpy.data.objects.new("heap", me)
        bpy.context.collection.objects.link(o)
        o.location = (x, y, z)
        m = mat("spice", colour, rough=0.95, grain=0.5, grain_scale=34)
        m.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.15
        me.materials.append(m)
        return o

    def bowl(self, x, y, r, h, material, z=0.0):
        t = 0.28
        out = [(0.0, 0.0), (r * 0.42, 0.0), (r * 0.46, 0.15)]
        out += [(r * (0.46 + 0.54 * math.sin(a)), 0.15 + (h - 0.15) * (1 - math.cos(a))) for a in [math.pi / 2 * i / 24 for i in range(1, 25)]]
        lip = [(r - t * (1 - math.cos(a)) / 2, h + t / 2 * math.sin(a)) for a in [math.pi * i / 8 for i in range(1, 8)]]
        inner = [(max(a - t, 0), b + t * 0.8) for a, b in reversed(out) if b + t * 0.8 < h]
        return self.lathe(out + lip + inner + [(0.0, inner[-1][1])], material, x, y, z)

    # -- scenes
    def water(self):
        self.sky("brown_photostudio_02", 118, 1.1, mirrored=0.7)
        self.surface("wood_table_001", 150, 75, tint=(0.80, 0.94, 1.0))
        self.place(-3.8, 0.4, -148)
        glass = mat("tumbler", (1, 1, 1), rough=0, trans=1, ior=1.5)
        water = mat("drink", (0.985, 0.995, 1), rough=0, trans=1, ior=1.333)
        gx, gy, r, h = 7.2, 3.6, 3.6, 11.0
        base_t, wall = 0.45, 0.2
        ri = r - wall
        self.lathe([(0, 0), (r - 0.75, 0), (r - 0.5, 0.12), (r - 0.42, 0.4), (r, h - 0.1), (r - wall / 2, h), (ri, h - 0.1), (ri - 0.42, base_t + 0.35), (ri - 0.8, base_t), (0, base_t)], glass, gx, gy, 0.04)
        fill = 8.2
        rf = ri - 0.42 + 0.42 * (fill - base_t - 0.35) / (h - base_t - 0.45)
        self.lathe([(0, base_t + 0.01), (ri - 0.8, base_t + 0.01), (ri - 0.415, base_t + 0.36), (rf + 0.004, fill), (rf - 0.12, fill - 0.07), (rf - 0.35, fill - 0.09), (0, fill - 0.09)], water, gx, gy, 0.04)
        self.load("potted_plant_04", -17, 46, 0, 30, 1.0)
        self.load("lemon", 18.5, 16, 0, 40, 0.75)
        self.load("lemon", 25, 21, 0, 160, 0.75)
        self.look((-9, -44, 15), (1.4, 1.2, 4.6), 62, 2.4, focus=(-1.5, -2, 2))

    def soil(self):
        self.sky("farm_field", 150, 0.75, mirrored=0.25)
        self.sun(28, 62, 5.0, (1.0, 0.80, 0.56))
        self.surface("farm_soil", 1400, 110, bump=5.0, level=(-3.5, -1.0, 9))
        self.place(-3.5, -1.0, -150, z=0.45)
        plants = [(11, 12, 0.8), (14, 32, 0.8), (18, 54, 0.8), (23, 80, 0.8), (29, 112, 0.8), (36, 150, 0.8),
                  (-15, 18, 0.8), (-22, 44, 0.8), (-31, 74, 0.8), (-42, 108, 0.8), (-56, 150, 0.8), (62, 100, 0.8), (76, 150, 0.8)]
        for i, (x, y, k) in enumerate(plants):
            self.load("weed_plant_02", x, y, 0.4, 70 * i, k, pick=i)
        self.load("trowel_01", 14.5, -1.0, 0.5, 24, 0.85)
        self.look((-9, -43, 13.5), (1.6, 2.5, 4.4), 56, 1.5, focus=(-2, -3, 2))

    def food(self):
        self.sky("brown_photostudio_02", 200, 1.25, mirrored=0.3)
        self.surface("wood_table_worn", 400, 120)
        self.place(-4.6, -1.2, -150)
        brass = mat("brass", (0.80, 0.52, 0.22), metal=1, rough=0.26, grain=0.3, grain_scale=4)
        dark = mat("stone", (0.045, 0.043, 0.042), rough=0.5, grain=0.4, grain_scale=10)
        for x, y, r, h, m, c, k in ((8.6, 6.0, 6.0, 4.0, brass, (0.78, 0.30, 0.010), 0), (-6.5, 18.5, 6.2, 4.1, dark, (0.40, 0.030, 0.010), 9),
                                    (19.5, 20.0, 5.6, 3.9, dark, (0.21, 0.085, 0.022), 21)):
            self.bowl(x, y, r, h, m)
            self.heap(x, y, h - 0.85, r - 0.42, 2.5, c, k)
        self.load("brass_pot_01", 7, 48, 0, 20)
        self.look((-9, -41, 23), (1.8, 3.4, 1.8), 58, 2.6, focus=(-2, -3, 2))

    def wet(self, m):
        """Brighter and glossier than the asset: a fresh, silver fish."""
        nt = m.node_tree
        p = nt.nodes["Principled BSDF"]
        old = p.inputs["Base Color"].links[0].from_socket
        g = nt.nodes.new("ShaderNodeGamma")
        g.inputs["Gamma"].default_value = 0.52
        nt.links.new(old, g.inputs[0])
        nt.links.new(g.outputs[0], p.inputs["Base Color"])
        p.inputs["Coat Weight"].default_value, p.inputs["Coat Roughness"].default_value = 0.8, 0.12

    def fish(self):
        self.sky("bell_park_pier", 150, 1.1, mirrored=0.3)
        self.sun(48, 60, 2.2, (1.0, 0.93, 0.84))
        # a plank along the front, and behind it a steel tray of ice with the catch
        plank = self.surface("weathered_planks", 300, 95)
        plank.data.transform(Matrix.Diagonal((1, 0.12, 1, 1)))
        plank.location.y = -8.5
        steel = mat("steel", (0.62, 0.63, 0.65), metal=1, rough=0.32, grain=0.2, grain_scale=2)
        for y, z, d, h in ((9.9, -4, 0.5, 5.6), (60, -4, 100, 1.0)):
            bpy.ops.mesh.primitive_cube_add(size=1, location=(0, y, z + h / 2), scale=(300, d, h))
            bpy.context.object.data.materials.append(steel)
        ice = mat("ice", (0.97, 0.98, 0.99), rough=0.16, trans=0.45, ior=1.31, coat=0.5, grain=0.5, grain_scale=2)
        snow = mat("snow", (0.90, 0.94, 0.97), rough=0.6, grain=1.0, grain_scale=2)
        shapes = []
        for i in range(10):
            bpy.ops.mesh.primitive_cube_add(size=1.0)
            o = bpy.context.object
            for v in o.data.vertices:
                v.co *= random.uniform(0.7, 1.15)
            b = o.modifiers.new("b", "BEVEL")
            b.width, b.segments = 0.14, 3
            o = base.models.apply_modifiers(o)
            base.models.smooth(o, 60)
            o.data.materials.clear()
            o.data.materials.append(ice if i % 5 else snow)
            o.hide_render = True
            shapes.append(o.data)
        ground = lambda x, y: 0.3 + 0.13 * (y - 10) + 0.8 * noise.noise(Vector((x, y, 0)) * 0.12)
        for i in range(5200):
            o = bpy.data.objects.new("ice", random.choice(shapes))
            bpy.context.collection.objects.link(o)
            x, y = random.uniform(-45, 60), 10.8 + 62 * random.random() ** 1.25
            k = random.uniform(1.0, 2.1)
            axis = Vector((random.random(), random.random(), random.random())).normalized()
            o.matrix_world = Matrix.Translation((x, y, ground(x, y) - 1.4 * random.random())) @ Matrix.Rotation(random.uniform(0, 6), 4, axis) @ Matrix.Scale(k, 4)
        for x, y, a in ((13.5, 23.0, -66), (19.0, 31.5, -72), (4.0, 35.5, -78), (-13, 28.0, -82), (38, 27.0, -62)):
            fish = self.load("BarramundiFish", x, y, ground(x, y) + 0.2, a, 0.6, tilt=(0, 78))
            for o in fish.children:
                self.wet(o.data.materials[0])
        self.place(-3.8, -2.0, -150)
        self.look((-9, -40, 27), (2.0, 5.2, 1.6), 54, 2.8, focus=(-2, -3, 2))

    def strips(self):
        """Five strips in a fan on black, one lit by each of the studio's soft boxes."""
        for p in self.parts.values():
            p.show(False)
        self.drop.o.hide_render = True
        for name, power in (("contact", 0.30), ("goldprint", 0.30)):
            p = self.m[name].node_tree.nodes["Principled BSDF"]
            p.inputs["Emission Color"].default_value, p.inputs["Emission Strength"].default_value = (*base.GOLD, 1), power
        self.s.render.resolution_y = self.s.render.resolution_x
        for l in self.lights.values():
            l.hide_render = False
            l.data.energy *= 1.7
        kit = [o for o in self.strip.e.children if o.type == "MESH" and o is not self.drop.o]
        colours = [(0.16, 0.55, 0.85), (0.35, 0.66, 0.16), (0.95, 0.52, 0.12), (0.80, 0.16, 0.12), (0.46, 0.30, 0.85)]
        for i, c in enumerate(colours):
            root = bpy.data.objects.new("s", None)
            bpy.context.collection.objects.link(root)
            for o in kit:
                k = o.copy()
                k.data = o.data.copy()
                bpy.context.collection.objects.link(k)
                k.parent, k.matrix_parent_inverse, k.matrix_basis, k.hide_render = root, Matrix.Identity(4), o.matrix_local, False
                if k.data.materials[0].name.startswith("film_sensing"):
                    m = k.data.materials[0].copy()
                    k.data.materials[0] = m
                    p = m.node_tree.nodes["Principled BSDF"]
                    p.inputs["Emission Color"].default_value, p.inputs["Emission Strength"].default_value = (*c, 1), 0.6
            a = math.radians(-16 * (i - 2))
            root.matrix_world = Matrix.Rotation(a, 4, "Z") @ Matrix.Translation((0, 4.4, 0.12 * i))
        self.strip.show(False)
        self.look((0, -8.5, 13.5), (0, 3.7, 0), 88, 8)


if __name__ == "__main__":
    ap = base.ap
    ap.add_argument("--assets", required=True)
    ap.add_argument("--scenes", default="water,soil,food,fish,strips")
    ap.set_defaults(size=1600, samples=80)
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    for name in args.scenes.split(","):
        still = Still(args, name)
        still.s.render.filepath = os.path.join(args.out, name + ".png")
        bpy.ops.render.render(write_still=True)
