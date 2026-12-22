"""The photos on the home page: a network switch, modeled and lit in Blender.

    pip install bpy==5.3.1 pillow
    python art/switch.py renders/                    every picture, full size
    python art/switch.py renders/ hero --scale 0.4   a quick look at one
    python art/develop.py renders/                   writes public/render/

One unit is one centimeter. The switch faces -y, x runs along the ports and z
is up. Jacks, plugs and port spacing follow the real sizes.
"""

import argparse
import math
import random
from pathlib import Path

import bpy  # must come first: it provides the two modules below

import bmesh
from mathutils import Vector

FONT = Path(__file__).with_name("label.ttf")

GREEN_PORT = 19
OPEN_PORTS = {*range(1, 15), 16, 17, 18, 20, 22, 24, 30, 33, 41}

# Framing: size in pixels, where the camera is, what it points at, what is in
# focus, lens in millimeters and f-stop.
VIEWS = {
    "hero": dict(
        size=(2400, 1350), camera=(-21.4, -15.5, 3.2), target=(-2.5, -1.5, -2.5), focus=(-1.6, -1.2, 0.3), lens=49, stop=0.35
    ),
    "hero-phone": dict(
        size=(1170, 1270), camera=(-17, -15, 3.0), target=(-0.4, -1.5, -2.3), focus=(-1.6, -1.2, 0.3), lens=54, stop=0.35
    ),
    "close": dict(
        size=(2400, 1100),
        camera=(-9.5, -11, 2.1),
        target=(-3.9, -1.4, 0.05),
        focus=(-1.2, -1.0, 0.7),
        lens=56,
        stop=0.26,
        also_open={15, 21},
    ),
}
# The hero again with one group of link lights off, so the page can blink them.
VIEWS["hero-off-a"] = VIEWS["hero"] | dict(off="B")
VIEWS["hero-off-b"] = VIEWS["hero"] | dict(off="C")


# Materials ---------------------------------------------------------------


def material(name, color, rough=0.5, metal=0.0, grain=0.0, grain_scale=400, smudge=0.0, glow=None, **extra):
    """A surface. `grain` is fine bump, `smudge` varies how polished it is."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    surface = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    put = surface.inputs
    put["Base Color"].default_value = (*color, 1)
    put["Roughness"].default_value = rough
    put["Metallic"].default_value = metal
    for key, value in extra.items():
        put[key.replace("_", " ").title().replace("Ior", "IOR")].default_value = value
    if glow:
        hue, strength = glow
        put["Emission Color"].default_value = (*hue, 1)
        put["Emission Strength"].default_value = strength

    def noise(scale, detail):
        n = nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = detail
        links.new(nodes.new("ShaderNodeTexCoord").outputs["Object"], n.inputs["Vector"])
        return n.outputs["Fac"]

    if grain:
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = grain
        bump.inputs["Distance"].default_value = 0.004
        links.new(noise(grain_scale, 3), bump.inputs["Height"])
        links.new(bump.outputs["Normal"], put["Normal"])
    if smudge:
        spread = nodes.new("ShaderNodeMapRange")
        spread.inputs["To Min"].default_value = rough - smudge
        spread.inputs["To Max"].default_value = rough + smudge
        links.new(noise(1.3, 6), spread.inputs["Value"])
        links.new(spread.outputs["Result"], put["Roughness"])
    return m


def make_materials(off):
    link = (0.0, 1.0, 0.33)
    jacket = dict(rough=0.46, grain=0.12, grain_scale=140, sheen_weight=0.12)
    return {
        "paint": material("paint", (0.018, 0.019, 0.020), 0.42, grain=0.35, grain_scale=90, smudge=0.08),
        "steel": material("steel", (0.56, 0.57, 0.58), 0.27, 1, grain=0.08, grain_scale=60, smudge=0.07),
        "plastic": material("plastic", (0.012, 0.012, 0.013), 0.38),
        # A touch of glow stands in for light bouncing around inside the jack.
        "gold": material("gold", (0.95, 0.60, 0.20), 0.34, 0.4, glow=((1, 0.55, 0.16), 0.02)),
        "clear": material("clear", (0.93, 0.96, 0.96), 0.06, transmission_weight=1, ior=1.49),
        "ink": material("ink", (0.42, 0.44, 0.44), 0.6),
        "black": material("black", (0.016, 0.017, 0.018), **jacket),
        "slate": material("slate", (0.06, 0.066, 0.07), **jacket),
        "green": material("green", (0.0, 0.22, 0.085), **jacket),
        "led-off": material("led-off", (0.05, 0.07, 0.06), 0.25, coat_weight=0.5),
        **{
            f"led-{g}": material(f"led-{g}", (0.02, 0.1, 0.06), 0.3, glow=(link, 0 if g == off else 26)) for g in "ABC"
        },
    }


# Shapes ------------------------------------------------------------------


def add(name, data, mat):
    o = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(o)
    data.materials.append(mat)
    return o


def plate(outlines, y, thickness, bevel, mat):
    """Sheet metal: the first outline (x, z) is the edge, the rest are holes."""
    c = bpy.data.curves.new("plate", "CURVE")
    c.dimensions, c.fill_mode = "2D", "BOTH"
    c.extrude, c.bevel_depth, c.bevel_resolution = thickness / 2, bevel, 2
    for outline in outlines:
        s = c.splines.new("POLY")
        s.points.add(len(outline) - 1)
        s.use_cyclic_u = True
        for p, (x, z) in zip(s.points, outline):
            p.co = (x, z, 0, 1)
    o = add("plate", c, mat)
    o.rotation_euler = (math.pi / 2, 0, 0)
    o.location = (0, y, 0)
    return o


def rect(x, z, w, h, r=0.0, steps=5):
    if not r:
        return [(x - w / 2, z - h / 2), (x + w / 2, z - h / 2), (x + w / 2, z + h / 2), (x - w / 2, z + h / 2)]
    corners = (
        (x + w / 2 - r, z - h / 2 + r, -90),
        (x + w / 2 - r, z + h / 2 - r, 0),
        (x - w / 2 + r, z + h / 2 - r, 90),
        (x - w / 2 + r, z - h / 2 + r, 180),
    )
    turns = [math.radians(90 * i / (steps - 1)) for i in range(steps)]
    return [
        (cx + r * math.cos(math.radians(a) + t), cz + r * math.sin(math.radians(a) + t)) for cx, cz, a in corners for t in turns
    ]


def box(x, y, z, w, d, h, mat, bevel=0.0):
    mesh, b = bpy.data.meshes.new("box"), bmesh.new()
    bmesh.ops.create_cube(b, size=1)
    for v in b.verts:
        v.co = Vector((v.co.x * w, v.co.y * d, v.co.z * h))
    if bevel:
        bmesh.ops.bevel(b, geom=b.edges[:], offset=bevel, segments=2, affect="EDGES", profile=0.7)
    b.to_mesh(mesh)
    b.free()
    o = add("box", mesh, mat)
    o.location = (x, y, z)
    return o


def tube(points, radius, mat, smooth=False):
    c = bpy.data.curves.new("tube", "CURVE")
    c.dimensions, c.bevel_depth = "3D", radius
    if not smooth:
        c.bevel_resolution = 2
        s = c.splines.new("POLY")
        s.points.add(len(points) - 1)
        for p, q in zip(s.points, points):
            p.co = (*q, 1)
        return add("tube", c, mat)
    c.bevel_resolution, c.resolution_u = 8, 24
    s = c.splines.new("BEZIER")
    s.bezier_points.add(len(points) - 1)
    for p, q in zip(s.bezier_points, points):
        p.co = q
        p.handle_left_type = p.handle_right_type = "AUTO"
    # A cable leaves its plug straight before it starts to fall.
    first = s.bezier_points[0]
    first.handle_left_type = first.handle_right_type = "FREE"
    first.handle_right = Vector(points[0]) + Vector((0, -1.3, 0))
    first.handle_left = Vector(points[0]) + Vector((0, 0.5, 0))
    return add("tube", c, mat)


def join(parts):
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return bpy.context.object


def copy(o, x, y, z, turn=0.0, yaw=0.0):
    n = bpy.data.objects.new(o.name, o.data)
    bpy.context.scene.collection.objects.link(n)
    n.location = (x, y, z)
    n.rotation_euler = (0, turn, yaw)
    return n


# Parts -------------------------------------------------------------------


def make_jack(mats):
    """An RJ45 jack with its latch notch up and eight gold contacts."""
    w, floor = 1.19 / 2, -0.44
    lip, step, top = floor + 0.70, floor + 0.87, floor + 0.97
    opening = [(-w, floor), (w, floor), (w, lip), (0.31, lip), (0.31, step), (0.17, step), (0.17, top)]
    opening += [(-0.17, top), (-0.17, step), (-0.31, step), (-0.31, lip), (-w, lip)]
    windows = [rect(side * 0.455, 0.36, 0.235, 0.155, 0.02) for side in (-1, 1)]
    dark = mats["plastic"]
    parts = [
        plate([rect(0, 0, 1.36, 1.10, 0.03), opening, *windows], -0.015, 0.05, 0.008, mats["steel"]),
        plate([rect(0, 0, 1.32, 1.06), [(x * 0.985, z * 0.985) for x, z in opening]], 0.10, 0.12, 0.004, dark),
        box(0, 0.95, -0.50, 1.3, 1.7, 0.1, dark),
        box(0, 0.95, 0.50, 1.3, 1.7, 0.1, dark),
        box(-0.655, 0.95, 0, 0.1, 1.7, 1.1, dark),
        box(0.655, 0.95, 0, 0.1, 1.7, 1.1, dark),
        box(0, 1.8, 0, 1.3, 0.1, 1.1, dark),
    ]
    for i in range(8):
        x = (i - 3.5) * 0.102
        parts.append(tube([(x, 0.17, -0.41), (x, 0.22, -0.39), (x, 0.62, -0.13), (x, 1.0, -0.04)], 0.024, mats["gold"]))
    return join(parts)


def make_plug(jacket, clear):
    """A molded boot around a clear plug, latch up, pointing into the switch."""
    # Cross-sections from tip to tail: y, half width, half height, corner radius.
    profile = [(-0.10, 0.565, 0.385, 0.16), (-0.16, 0.585, 0.405, 0.17), (-0.62, 0.585, 0.405, 0.17)]
    profile += [(-0.72, 0.57, 0.395, 0.19), (-1.05, 0.46, 0.36, 0.27), (-1.30, 0.385, 0.345, 0.33)]
    y = -1.34
    for _ in range(7):  # strain relief ribs
        profile += [(y, 0.355, 0.335, 0.33), (y - 0.035, 0.355, 0.335, 0.33)]
        profile += [(y - 0.05, 0.30, 0.29, 0.28), (y - 0.105, 0.30, 0.29, 0.28)]
        y -= 0.125
    profile += [(y, 0.34, 0.33, 0.32), (y - 0.05, 0.335, 0.325, 0.32), (y - 0.07, 0.27, 0.27, 0.26)]

    around = 40
    mesh, b = bpy.data.meshes.new("boot"), bmesh.new()
    rings = []
    for y, half_w, half_h, r in profile:
        r = min(r, half_w - 0.002, half_h - 0.002)
        ring = []
        for k in range(around):
            a = 2 * math.pi * (k + 0.5) / around
            c, s = math.cos(a), math.sin(a)
            ring.append(b.verts.new((math.copysign(half_w - r, c) + r * c, y, math.copysign(half_h - r, s) + r * s)))
        rings.append(ring)
    for near, far in zip(rings, rings[1:]):
        for k in range(around):
            b.faces.new((near[k], near[(k + 1) % around], far[(k + 1) % around], far[k]))
    b.faces.new(rings[0][::-1])
    b.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    b.to_mesh(mesh)
    b.free()
    boot = add("boot", mesh, jacket)
    bpy.ops.object.select_all(action="DESELECT")
    boot.select_set(True)
    bpy.context.view_layer.objects.active = boot
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))

    body = box(0, 0.42, -0.09, 1.12, 1.2, 0.64, clear, 0.03)
    latch = box(0, 0.05, 0.335, 0.30, 0.9, 0.045, clear, 0.012)
    latch.rotation_euler = (math.radians(-7), 0, 0)
    guard = box(0, -0.36, 0.45, 0.34, 0.50, 0.10, jacket, 0.035)
    return join([boot, body, latch, guard])


def label(text, x, z, font, ink):
    c = bpy.data.curves.new("label", "FONT")
    c.body, c.font, c.size, c.extrude = text, font, 0.21, 0.0008
    c.align_x, c.align_y = "CENTER", "CENTER"
    o = add("label", c, ink)
    o.rotation_euler = (math.pi / 2, 0, 0)
    o.location = (x, -0.0285, z)


# The rack ----------------------------------------------------------------


class Rack:
    def __init__(self, mats):
        self.mats = mats
        self.font = bpy.data.fonts.load(str(FONT))
        self.jack = make_jack(mats)
        lights = {k: mats[f"led-{k}"] for k in ("A", "B", "C", "off")}
        self.leds = {k: box(0, -0.018, 0, 0.225, 0.06, 0.145, m, 0.018) for k, m in lights.items()}
        self.plugs = {k: make_plug(mats[k], mats["clear"]) for k in ("black", "slate", "green")}

    def switch(self, z0, cable, light, numbers):
        """48 ports in banks of six, then four fiber slots. `cable` and `light`
        take a port number and give a jacket and a light group, or None."""
        paint, steel, dark = self.mats["paint"], self.mats["steel"], self.mats["plastic"]
        columns = [-14.5 + i * 1.43 + (i // 6) * 0.62 for i in range(24)]
        slots = [(columns[-1] + 2.4 + i * 1.62, z0 + s * 0.62) for i in range(2) for s in (1, -1)]
        holes = [rect(x, z0 + s * 0.80, 1.38, 1.12, 0.03) for x in columns for s in (1, -1)]
        holes += [rect(x, z, 1.42, 1.0, 0.03) for x, z in slots]
        plate([rect(0, z0, 48.2, 4.36, 0.04), *holes], 0.05, 0.12, 0.018, paint)
        box(0, 12, z0, 44, 19.7, 4.3, dark)
        for x, z in slots:
            plate([rect(x, z, 1.38, 0.96, 0.03), rect(x, z, 1.24, 0.82, 0.02)], -0.03, 0.10, 0.008, steel)
            box(x, 0.9, z, 1.3, 0.1, 0.9, dark)

        for i, x in enumerate(columns):
            for s in (1, -1):  # odd ports on top, even ports upside down below
                port, z, turn = i * 2 + (1 if s > 0 else 2), z0 + s * 0.80, 0 if s > 0 else math.pi
                copy(self.jack, x, 0, z, turn)
                group = light(port)
                for side in (-1, 1):
                    activity = side * s < 0
                    lit = group if activity else ("A" if port % 5 else "off")
                    copy(self.leds[lit if group else "off"], x + side * 0.455, 0, z + s * 0.36, turn)
                if numbers:
                    label(str(port), x, z0 + s * 1.62, self.font, self.mats["ink"])
                if cable(port):
                    self.plug_in(cable(port), x, z, s, z0 - 13)

    def plug_in(self, jacket, x, z, s, floor):
        x_plug = x + random.uniform(-0.03, 0.03)
        copy(self.plugs[jacket], x_plug, -0.02, z, 0 if s > 0 else math.pi, random.uniform(-0.03, 0.03))
        sway = random.uniform(-0.5, 0.5)
        reach = random.uniform(4.3, 5.4) + (0.55 if s > 0 else -0.35)
        lean = (x + 3) * 0.05
        path = [
            (x_plug, -2.35, z),
            (x_plug + sway * 0.25, -reach, z - 1.5 - random.random() * 0.5),
            (x_plug + sway + lean * 0.3, -reach - 0.1, z - 5.0),
            (x_plug + sway * 1.6 + lean, -reach + 0.8, floor),
        ]
        tube(path, 0.255, self.mats[jacket], smooth=True)

    def hide_originals(self):
        """Every part above was copied from one at the origin."""
        for o in (self.jack, *self.leds.values(), *self.plugs.values()):
            o.hide_render = True


def build(off=None, also_open=()):
    random.seed(4)
    mats = make_materials(off)
    rack = Rack(mats)
    is_open = OPEN_PORTS | set(also_open)

    def cable(port):
        if port == GREEN_PORT:
            return "green"
        return None if port in is_open else "slate" if port % 7 == 3 else "black"

    def cable_below(port):
        return None if port * 37 % 5 < 2 else "slate" if port % 6 == 0 else "black"

    def light(port):
        if port == GREEN_PORT:
            return "A"
        return None if port in is_open else "ABC"[port * 7 % 3]

    rack.switch(0, cable, light, numbers=True)
    rack.hide_originals()
    rack.switch(-8.95, cable_below, lambda port: "ABC"[port * 5 % 3] if cable_below(port) else None, numbers=False)
    for z in (4.48, -4.48, 8.95):
        plate([rect(0, z, 48.2, 4.36, 0.04)], 0.05, 0.12, 0.018, mats["paint"])


# Light and camera ----------------------------------------------------------


def aim(o, target):
    o.rotation_euler = (Vector(target) - o.location).to_track_quat("-Z", "Y").to_euler()


def soft_light(location, target, width, height, power, color):
    data = bpy.data.lights.new("light", "AREA")
    data.shape, data.size, data.size_y, data.energy, data.color = "RECTANGLE", width, height, power, color
    o = bpy.data.objects.new("light", data)
    bpy.context.scene.collection.objects.link(o)
    o.location = location
    aim(o, target)


def light_scene():
    soft_light((-6, -20, 26), (1, 0, 0), 34, 5, 22000, (1, 0.97, 0.93))  # key, a long strip overhead
    soft_light((-25, -10, 3), (-1, 0, 0), 3, 14, 3520, (0.75, 0.87, 1))  # rim, draws the steel edges
    soft_light((31, -16, 8), (1, 0, 0), 4, 12, 2200, (0.7, 0.85, 1))  # fill, from the far end
    world = bpy.data.worlds.new("room")
    world.use_nodes = True
    room = world.node_tree.nodes["Background"].inputs
    room[0].default_value, room[1].default_value = (0.5, 0.6, 0.65, 1), 0.012
    bpy.context.scene.world = world


def render(name, out, scale, samples):
    view = VIEWS[name]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.preferences.addon_enable(module="cycles")
    build(view.get("off"), view.get("also_open", ()))
    light_scene()

    scene = bpy.context.scene
    lens = bpy.data.cameras.new("camera")
    camera = bpy.data.objects.new("camera", lens)
    scene.collection.objects.link(camera)
    scene.camera = camera
    camera.location = view["camera"]
    aim(camera, view["target"])
    toward = (Vector(view["target"]) - camera.location).normalized()
    lens.lens, lens.sensor_width = view["lens"], 36
    lens.dof.use_dof, lens.dof.aperture_fstop = True, view["stop"]
    lens.dof.focus_distance = (Vector(view["focus"]) - camera.location).dot(toward)

    scene.render.engine = "CYCLES"
    cycles = scene.cycles
    cycles.device, cycles.samples = "CPU", samples
    cycles.use_adaptive_sampling, cycles.adaptive_threshold = True, 0.02
    cycles.use_denoising, cycles.denoiser = True, "OPENIMAGEDENOISE"
    cycles.max_bounces, cycles.sample_clamp_indirect = 8, 6
    cycles.caustics_refractive = cycles.caustics_reflective = False
    scene.render.resolution_x, scene.render.resolution_y = (round(n * scale) for n in view["size"])
    scene.view_settings.view_transform, scene.view_settings.look = "AgX", "AgX - Medium High Contrast"
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str((out / f"{name}.png").resolve())
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    args = argparse.ArgumentParser(description="Render the home page photos.")
    args.add_argument("out", type=Path)
    args.add_argument("views", nargs="*", help=", ".join(VIEWS))
    args.add_argument("--scale", type=float, default=1)
    args.add_argument("--samples", type=int, default=64)
    args = args.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    for name in args.views or VIEWS:
        render(name, args.out, args.scale, args.samples)
