"""The pictures on the site: the rover and its route as a long-exposure photo.

    pip install bpy==5.3.1 pillow
    python art/route.py renders/                    every picture, full size
    python art/route.py renders/ hero --scale 0.33  a quick look at one
    python art/develop.py renders/                  writes public/render/

The line is art/route.json, recorded by art/trace.py from the real program. As
in a real long exposure, it is brighter where the rover moves slowly. One unit
is 10 centimeters, x is east, y is north and z is up.
"""

import argparse
import json
import math
import random
from pathlib import Path

import bpy  # must come first: it provides the two modules below

import bmesh
import numpy as np
from mathutils import Vector

import rover

ROUTE = json.loads(Path(__file__).with_name("route.json").read_text())

# Framing: size in pixels, where the camera is, what it points at, what is in
# focus, lens in millimeters, f-stop, how bright the line is, and the lamps (1 if
# not given).
VIEWS = {
    "hero": dict(
        size=(2400, 1350),
        camera=(-7.6, 18.5, 2.5),
        target=(3.6, 15.3, 0.35),
        focus=(-0.4, 14.9, 1),
        lens=36,
        stop=0.4,
        light=5,
        rover=True,
    ),
    "hero-phone": dict(
        size=(1170, 1270),
        camera=(-7.6, 18.7, 2.9),
        target=(3.6, 13.65, -0.35),
        focus=(-0.4, 14.9, 1),
        lens=47,
        stop=0.4,
        light=5,
        rover=True,
    ),
    "home": dict(
        size=(2400, 1200),
        camera=(8.4, -3.4, 2.2),
        target=(-1.6, -1.35, 0.6),
        focus=(0.6, 0, 1),
        lens=34,
        stop=0.3,
        light=5,
        rover=True,
        home=True,
        lamps=0.5,
    ),
    # A white screen standing on the floor, for the light under the recordings.
    "screen": dict(
        size=(2000, 1500),
        camera=(0, -60, 19),
        target=(0, 0, 0),
        focus=(0, -4, 0),
        lens=78,
        stop=4,
        screen=(16, 10),
        lamps=0,
    ),
}

# Where each light is, seen from the camera: distance past the subject, to its
# left, and above it. Then size, power, color and spread. The back light rakes
# across the floor toward the camera, which is what brings out the concrete. The
# other two are softboxes for the rover.
LIGHTS = {
    "back": ((26, 1, 9), (14, 4), 330, (0.80, 0.90, 1), 60),
    "side": ((-3.5, 9.5, 6), (4, 5), 420, (1, 0.95, 0.88), 60),
    "front": ((-6.5, -7.5, 7), (6, 6), 80, (0.92, 0.96, 1), 45),
}
TAPE = dict(west=-2.2, south=-2.2, east=38.7, north=17.2)
GREEN = (0.004, 0.8, 0.26)
SEEN = 0.45  # how bright the line looks, next to the light it throws


def material(name, color, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    surface = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    surface.inputs["Base Color"].default_value = (*color, 1)
    surface.inputs["Roughness"].default_value = rough
    return m, surface


def add(name, mesh, mat):
    mesh.materials.append(mat)
    o = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(o)
    return o


def nodes_of(m):
    """Shorthand for wiring up a material: returns three small helpers."""
    nodes, links = m.node_tree.nodes, m.node_tree.links
    where = nodes.new("ShaderNodeTexCoord").outputs["Object"]

    def noise(scale, detail=6, rough=0.55, stretch=(1, 1, 1), turn=0):
        mapping = nodes.new("ShaderNodeMapping")
        mapping.inputs["Scale"].default_value = stretch
        mapping.inputs["Rotation"].default_value = (0, 0, turn)
        links.new(where, mapping.inputs["Vector"])
        n = nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = detail
        n.inputs["Roughness"].default_value = rough
        links.new(mapping.outputs["Vector"], n.inputs["Vector"])
        return n.outputs["Fac"]

    def span(value, low, high, start=0.3, end=0.7):
        n = nodes.new("ShaderNodeMapRange")
        for name, v in (("From Min", start), ("From Max", end), ("To Min", low), ("To Max", high)):
            n.inputs[name].default_value = v
        links.new(value, n.inputs["Value"])
        return n.outputs["Result"]

    def math_(kind, a, b):
        n = nodes.new("ShaderNodeMath")
        n.operation = kind
        for slot, v in zip(n.inputs, (a, b)):
            if isinstance(v, (int, float)):
                slot.default_value = v
            else:
                links.new(v, slot)
        return n.outputs["Value"]

    return noise, span, math_


def concrete():
    """Dark polished concrete: cloudy from the pour, worn by the polisher, with
    fine grit and a few hairline scratches that only show in the light."""
    m, surface = material("concrete", (0.03, 0.03, 0.03), 0.3)
    nodes, links = m.node_tree.nodes, m.node_tree.links
    noise, span, math_ = nodes_of(m)

    clouds = math_("MULTIPLY", span(noise(0.22, 8, 0.6), 0.55, 1.35), span(noise(1.4, 10, 0.66), 0.72, 1.25))
    grit = span(noise(48, 3, 0.7), 0.82, 1.18)
    shade = math_("MULTIPLY", math_("MULTIPLY", clouds, grit), 0.04)
    color = nodes.new("ShaderNodeCombineColor")
    for name, tint in (("Red", 0.98), ("Green", 1.0), ("Blue", 1.05)):
        links.new(math_("MULTIPLY", shade, tint), color.inputs[name])
    links.new(color.outputs["Color"], surface.inputs["Base Color"])

    scratches = math_(
        "ADD",
        span(noise(5, 2, 0.5, (0.05, 9, 1), 0.5), 0, 0.09, 0.66, 0.72),
        span(noise(5, 2, 0.5, (0.05, 9, 1), 2.1), 0, 0.09, 0.67, 0.73),
    )
    polish = math_("MULTIPLY", span(noise(0.5, 9, 0.68), 0.2, 0.42), span(noise(9, 6, 0.7), 0.85, 1.2))
    links.new(math_("ADD", polish, scratches), surface.inputs["Roughness"])

    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.09
    bump.inputs["Distance"].default_value = 0.03
    links.new(math_("ADD", noise(2.2, 4), math_("MULTIPLY", noise(60, 3, 0.7), 0.5)), bump.inputs["Height"])
    links.new(bump.outputs["Normal"], surface.inputs["Normal"])
    return m


def floor():
    mesh = bpy.data.meshes.new("floor")
    mesh.from_pydata([(-90, -90, 0), (150, -90, 0), (150, 130, 0), (-90, 130, 0)], [], [(0, 1, 2, 3)])
    add("floor", mesh, concrete())


def tape_material():
    """Painter's tape: matte paper with fine ribs."""
    m, surface = material("tape", (0.005, 0.032, 0.135), 0.75)
    nodes, links = m.node_tree.nodes, m.node_tree.links
    noise, span, math_ = nodes_of(m)
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.35
    bump.inputs["Distance"].default_value = 0.012
    links.new(noise(42, 3, 0.6), bump.inputs["Height"])
    links.new(bump.outputs["Normal"], surface.inputs["Normal"])
    return m


def tape(rng):
    """The blue tape around the field, laid by hand."""
    blue = tape_material()
    w, s, e, n = (TAPE[k] for k in ("west", "south", "east", "north"))
    strips = [
        (w - 0.3, s, e + 0.35, s, 0.004),
        (w - 0.2, n, e + 0.3, n, 0.004),
        (w, s - 0.35, w, n + 0.25, 0.009),
        (e, s - 0.2, e, n + 0.4, 0.009),
    ]
    for x0, y0, x1, y1, height in strips:
        length = math.hypot(x1 - x0, y1 - y0)
        side = Vector((-(y1 - y0), x1 - x0, 0)) / length * 0.25
        bm, last = bmesh.new(), None
        for k in range(61):
            spot = Vector((x0, y0, height)).lerp(Vector((x1, y1, height)), k / 60)
            spot += side * rng.uniform(-0.05, 0.05)
            spot.z += rng.uniform(0, 0.004)
            pair = bm.verts.new(spot + side), bm.verts.new(spot - side)
            if last:
                bm.faces.new((last[0], last[1], pair[1], pair[0]))
            last = pair
        mesh = bpy.data.meshes.new("tape")
        bm.to_mesh(mesh)
        add("tape", mesh, blue)


def trail(name, points, brightness, height, radius=0.017, sides=8):
    """A thin glowing tube along the route."""
    points = np.array(points, float)
    xy = points[:, 1:] / 100
    step = np.gradient(xy, axis=0)
    distance = np.hypot(*step.T)
    speed = distance / np.maximum(np.gradient(points[:, 0]), 1e-3)
    exposure = np.clip(3 / np.maximum(speed, 0.6), 0.8, 2.6)
    exposure = np.convolve(np.pad(exposure, 7, "edge"), np.ones(15) / 15, "valid")
    ahead = step / np.maximum(distance, 1e-6)[:, None]

    verts, faces = [], []
    for i, ((x, y), (ax, ay)) in enumerate(zip(xy, ahead)):
        for s in range(sides):
            turn = 2 * math.pi * s / sides
            out, up = radius * math.cos(turn), radius * math.sin(turn)
            verts.append((x - ay * out, y + ax * out, height + up))
            if i:
                a, b = (i - 1) * sides, i * sides
                n = (s + 1) % sides
                faces.append((a + s, a + n, b + n, b + s))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.attributes.new("glow", "FLOAT", "POINT").data.foreach_set("value", np.repeat(exposure * brightness, sides))

    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    nodes.clear()
    glow, light, out = (nodes.new(f"ShaderNode{n}") for n in ("Attribute", "Emission", "OutputMaterial"))
    glow.attribute_name = "glow"
    light.inputs["Color"].default_value = (*GREEN, 1)
    # Seen directly, the line is dimmer than the light it throws, or it would
    # wash out to white.
    path, dim, scale = (nodes.new(f"ShaderNode{n}") for n in ("LightPath", "MapRange", "Math"))
    dim.inputs["To Min"].default_value, dim.inputs["To Max"].default_value = 1, SEEN
    links.new(path.outputs["Is Camera Ray"], dim.inputs["Value"])
    scale.operation = "MULTIPLY"
    links.new(glow.outputs["Fac"], scale.inputs[0])
    links.new(dim.outputs["Result"], scale.inputs[1])
    links.new(scale.outputs["Value"], light.inputs["Strength"])
    links.new(light.outputs["Emission"], out.inputs["Surface"])
    add(name, mesh, m)


def glowing():
    m = bpy.data.materials.new("screen")
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    nodes.clear()
    light, out = nodes.new("ShaderNodeEmission"), nodes.new("ShaderNodeOutputMaterial")
    light.inputs["Strength"].default_value = 3
    links.new(light.outputs["Emission"], out.inputs["Surface"])
    return m


def aim(o, target):
    o.rotation_euler = (Vector(target) - o.location).to_track_quat("-Z", "Y").to_euler()


def render(name, out, scale, samples):
    view = VIEWS[name]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    rng = random.Random(3)
    floor()
    home = ROUTE["home"]
    if view.get("screen"):
        wide, high = view["screen"]
        bpy.ops.mesh.primitive_plane_add(location=(0, 0, high / 2 + 0.15), rotation=(math.pi / 2, 0, 0))
        plane = bpy.context.object
        plane.scale = (wide / 2, high / 2, 1)
        plane.data.materials.append(glowing())
        focus = view["focus"]
    elif view.get("rover"):
        tape(rng)
        # The way out only, with the rover where it stops to turn back, or at home
        # again. A flash at the end of the exposure freezes it, as a photographer
        # would do.
        trail("out", ROUTE["points"][:home], view["light"], 0.3)
        ends = (60, 0) if view.get("home") else (home - 60, home - 1)
        (_, x0, y0), (_, x1, y1) = (ROUTE["points"][i] for i in ends)
        if view.get("home"):  # it backs up to where it started, so it faces the field
            x0, y0 = 2 * x1 - x0, 2 * y1 - y0
        heading = math.atan2(y1 - y0, x1 - x0)
        spot = (x1 / 100, y1 / 100)
        rover.build(spot, heading)
        focus = (*spot, 0.7)

    ahead = Vector(focus) - Vector(view["camera"])
    ahead = Vector((ahead.x, ahead.y, 0)).normalized()
    left = Vector((-ahead.y, ahead.x, 0))
    for role, ((past, aside, above), size, energy, color, spread) in LIGHTS.items():
        lamp = bpy.data.lights.new(role, "AREA")
        lamp.shape, lamp.size, lamp.size_y = "RECTANGLE", *size
        lamp.energy, lamp.color, lamp.spread = energy * view.get("lamps", 1), color, math.radians(spread)
        o = bpy.data.objects.new(role, lamp)
        o.location = Vector(focus) + ahead * past + left * aside + Vector((0, 0, above))
        aim(o, focus)
        scene.collection.objects.link(o)
    scene.world = bpy.data.worlds.new("dark")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.004, 0.005, 0.006, 1)

    lens = bpy.data.cameras.new("camera")
    camera = bpy.data.objects.new("camera", lens)
    camera.location = view["camera"]
    aim(camera, view["target"])
    lens.lens, lens.clip_end = view["lens"], 500
    lens.dof.use_dof, lens.dof.aperture_fstop = True, view["stop"]
    lens.dof.focus_distance = (Vector(view["focus"]) - camera.location).length
    scene.collection.objects.link(camera)
    scene.camera = camera

    scene.render.engine = "CYCLES"
    scene.cycles.device, scene.cycles.samples = "CPU", samples
    scene.cycles.use_denoising, scene.cycles.denoiser = True, "OPENIMAGEDENOISE"
    scene.cycles.sample_clamp_indirect = 8
    scene.view_settings.view_transform, scene.view_settings.look = "AgX", "AgX - Medium High Contrast"
    scene.render.resolution_x, scene.render.resolution_y = (round(s * scale) for s in view["size"])
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str((out / f"{name}.png").resolve())
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("out", type=Path)
    args.add_argument("views", nargs="*", help=f"any of: {', '.join(VIEWS)}")
    args.add_argument("--scale", type=float, default=1)
    args.add_argument("--samples", type=int, default=64)
    args = args.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    for name in args.views or VIEWS:
        render(name, args.out, args.scale, args.samples)
