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
# focus, lens in millimeters, f-stop and how bright the light is.
VIEWS = {
    "hero": dict(
        size=(2400, 1350),
        camera=(-6.5, 26, 4.6),
        target=(3.6, 20.65, -0.9),
        focus=(-0.4, 20.6, 1),
        lens=30,
        stop=0.3,
        light=5,
        rover=True,
    ),
    "hero-phone": dict(
        size=(1170, 1270),
        camera=(-6.5, 25.4, 4.9),
        target=(2.6, 18.75, -0.55),
        focus=(-0.4, 20.6, 1),
        lens=38,
        stop=0.3,
        light=5,
        rover=True,
    ),
    "home": dict(
        size=(1600, 1000), camera=(-6.2, -5, 3.6), target=(1.6, 1.6, 0.1), focus=(0.6, 0, 1), lens=40, stop=0.16, light=4
    ),
    "turn": dict(
        size=(2400, 1100), camera=(-10, 18, 4.6), target=(3, 22.8, -1.8), focus=(-0.4, 20.6, 1), lens=33, stop=0.16, light=6
    ),
}

TILE = 6
TAPE = dict(west=-2.2, south=-2.2, east=38.7, north=23)
GREEN = (0.01, 0.8, 0.31)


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


def tile_material():
    """Sealed vinyl: polished more in some places than others, and never flat."""
    m, surface = material("tile", (0.035, 0.037, 0.04), 0.25)
    nodes, links = m.node_tree.nodes, m.node_tree.links
    where = nodes.new("ShaderNodeTexCoord").outputs["Object"]

    def noise(scale, detail):
        n = nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = detail
        links.new(where, n.inputs["Vector"])
        return n.outputs["Fac"]

    polish = nodes.new("ShaderNodeMapRange")
    polish.inputs["To Min"].default_value = 0.13
    polish.inputs["To Max"].default_value = 0.45
    links.new(noise(1.3, 9), polish.inputs["Value"])
    links.new(polish.outputs["Result"], surface.inputs["Roughness"])

    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.05
    bump.inputs["Distance"].default_value = 0.05
    links.new(noise(26, 5), bump.inputs["Height"])
    links.new(bump.outputs["Normal"], surface.inputs["Normal"])
    return m


def floor(rng):
    gap, edge = 0.03, 0.022
    bm = bmesh.new()
    for i in range(-5, 14):
        for j in range(-5, 12):
            west, south = i * TILE + gap, j * TILE + gap
            east, north = (i + 1) * TILE - gap, (j + 1) * TILE - gap
            base = [(west, south), (east, south), (east, north), (west, north)]
            inner = [
                (west + edge, south + edge),
                (east - edge, south + edge),
                (east - edge, north - edge),
                (west + edge, north - edge),
            ]
            top = [bm.verts.new((x, y, rng.uniform(-0.006, 0.006))) for x, y in inner]
            low = [bm.verts.new((x, y, -0.06)) for x, y in base]
            bm.faces.new(top)
            for k in range(4):
                n = (k + 1) % 4
                bm.faces.new((low[k], low[n], top[n], top[k]))
    mesh = bpy.data.meshes.new("tiles")
    bm.to_mesh(mesh)
    add("tiles", mesh, tile_material())

    grout = bpy.data.meshes.new("grout")
    grout.from_pydata([(-60, -60, -0.05), (120, -60, -0.05), (120, 100, -0.05), (-60, 100, -0.05)], [], [(0, 1, 2, 3)])
    add("grout", grout, material("grout", (0.006, 0.006, 0.006), 0.9)[0])


def tape(rng):
    """The blue tape around the field, laid by hand."""
    blue = material("tape", (0.01, 0.075, 0.42), 0.42)[0]
    w, s, e, n = (TAPE[k] for k in ("west", "south", "east", "north"))
    strips = [
        (w - 0.3, s, e + 0.35, s, 0.02),
        (w - 0.2, n, e + 0.3, n, 0.02),
        (w, s - 0.35, w, n + 0.25, 0.035),
        (e, s - 0.2, e, n + 0.4, 0.035),
    ]
    for x0, y0, x1, y1, height in strips:
        length = math.hypot(x1 - x0, y1 - y0)
        side = Vector((-(y1 - y0), x1 - x0, 0)) / length * 0.25
        bm, last = bmesh.new(), None
        for k in range(61):
            spot = Vector((x0, y0, height)).lerp(Vector((x1, y1, height)), k / 60)
            spot += side * rng.uniform(-0.05, 0.05)
            spot.z += rng.uniform(0, 0.012)
            pair = bm.verts.new(spot + side), bm.verts.new(spot - side)
            if last:
                bm.faces.new((last[0], last[1], pair[1], pair[0]))
            last = pair
        mesh = bpy.data.meshes.new("tape")
        bm.to_mesh(mesh)
        add("tape", mesh, blue)


def trail(name, points, brightness, height, radius=0.022, sides=8):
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
    links.new(glow.outputs["Fac"], light.inputs["Strength"])
    links.new(light.outputs["Emission"], out.inputs["Surface"])
    add(name, mesh, m)


def aim(o, target):
    o.rotation_euler = (Vector(target) - o.location).to_track_quat("-Z", "Y").to_euler()


def render(name, out, scale, samples):
    view = VIEWS[name]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    rng = random.Random(3)
    floor(rng)
    tape(rng)
    home = ROUTE["home"]
    if view.get("rover"):
        # The way out only, with the rover where it stops to turn back. Its light
        # is 60 mm in front of the wheels. A flash at the end of the exposure
        # freezes it, as a photographer would do.
        trail("out", ROUTE["points"][:home], view["light"], 0.3)
        (_, x0, y0), (_, x1, y1) = ROUTE["points"][home - 60], ROUTE["points"][home - 1]
        heading = math.atan2(y1 - y0, x1 - x0)
        spot = (x1 / 100 - 0.6 * math.cos(heading), y1 / 100 - 0.6 * math.sin(heading))
        rover.build(spot, heading)
        lamp = bpy.data.lights.new("flash", "AREA")
        lamp.size, lamp.energy, lamp.color = 2.2, 125, (1, 0.97, 0.93)
        lamp.spread = math.radians(44)
        flash = bpy.data.objects.new("flash", lamp)
        flash.location = (-7, 25, 6)
        aim(flash, (*spot, 0.8))
        scene.collection.objects.link(flash)
    else:
        trail("out", ROUTE["points"][:home], view["light"], 1.0)
        trail("back", ROUTE["points"][home:], view["light"] * 0.7, 1.04)

    # One large soft light, high up behind the camera so the floor never glares.
    lamp = bpy.data.lights.new("key", "AREA")
    lamp.size, lamp.energy, lamp.color = 30, 19000, (0.86, 0.92, 1)
    key = bpy.data.objects.new("key", lamp)
    key.location = (-34, 16, 30)
    aim(key, (16, 10, 0))
    scene.collection.objects.link(key)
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
    args.add_argument("--samples", type=int, default=48)
    args = args.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    for name in args.views or VIEWS:
        render(name, args.out, args.scale, args.samples)
