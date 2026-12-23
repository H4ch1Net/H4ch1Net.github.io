"""Export the rover for the live scene on the home page.

    python art/web.py

Writes src/client/scene/rover.bin, gzipped: a line of JSON, then the numbers of every
mesh. src/client/scene/model.js reads it. Each wheel is its own group, so it can
turn. How much light reaches each point, and the floor around the rover, is
worked out here once, with Cycles.
"""

import gzip
import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import rover as model  # noqa: E402

OUT = HERE.parent / "src" / "client" / "scene" / "rover.bin"
STEP = 0.02  # mm: positions are saved as whole numbers of this
SHADE, REACH = 96, 320  # points along each side of the floor's shade map, and its half width in mm


def join(objects):
    """One plain mesh from many objects, with soft edges."""
    graph = bpy.context.evaluated_depsgraph_get()
    for o in objects:
        mesh = bpy.data.meshes.new_from_object(o.evaluated_get(graph))
        mesh.transform(o.matrix_world)
        flat = bpy.data.objects.new("flat", mesh)
        bpy.context.scene.collection.objects.link(flat)
        flat.select_set(True)
        bpy.context.view_layer.objects.active = flat
        bpy.data.objects.remove(o)
    bpy.ops.object.join()
    whole = bpy.context.view_layer.objects.active
    whole.data.shade_smooth()
    whole.data.set_sharp_from_angle(angle=math.radians(50))
    soften = whole.modifiers.new("soften", "WEIGHTED_NORMAL")
    soften.keep_sharp, soften.weight = True, 100
    bpy.ops.object.modifier_apply(modifier="soften")
    bpy.ops.object.select_all(action="DESELECT")
    return whole


def bake(objects):
    """Save how open each vertex is to the light, with the floor in place."""
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=SHADE - 1, y_subdivisions=SHADE - 1, size=2 * REACH)
    ground = bpy.context.active_object
    ground.select_set(False)
    scene = bpy.context.scene
    scene.render.engine, scene.cycles.device, scene.cycles.samples = "CYCLES", "CPU", 64
    scene.world = bpy.data.worlds.new("world")
    scene.world.light_settings.distance = 120
    for o in [*objects, ground]:
        o.data.color_attributes.new("open", "FLOAT_COLOR", "CORNER")
        o.data.color_attributes.active_color = o.data.color_attributes["open"]
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
        o.select_set(False)
    shade = np.zeros((SHADE, SHADE))
    for loop, light in zip(ground.data.loops, ground.data.color_attributes["open"].data):
        x, y, _ = ground.data.vertices[loop.vertex_index].co
        shade[round((y / REACH + 1) / 2 * (SHADE - 1)), round((x / REACH + 1) / 2 * (SHADE - 1))] = light.color[0]
    return np.round(np.clip(shade, 0, 1) * 255).astype("u1")


def numbers(o):
    """Unique corners and the triangles between them."""
    mesh = o.data
    mesh.calc_loop_triangles()
    count = len(mesh.loops)
    where = np.empty(count, np.int32)
    mesh.loops.foreach_get("vertex_index", where)
    spots = np.empty(len(mesh.vertices) * 3, np.float32)
    mesh.vertices.foreach_get("co", spots)
    normals = np.empty(count * 3, np.float32)
    mesh.corner_normals.foreach_get("vector", normals)
    light = np.empty(count * 4, np.float32)
    mesh.color_attributes["open"].data.foreach_get("color", light)
    faces = np.empty(len(mesh.loop_triangles) * 3, np.int32)
    mesh.loop_triangles.foreach_get("loops", faces)

    spots = np.round(spots.reshape(-1, 3)[where] / STEP).astype(np.int64)
    normals = np.round(normals.reshape(-1, 3) * 127).astype(np.int64)
    light = np.round(np.clip(light.reshape(-1, 4)[:, 0], 0, 1) * 63).astype(np.int64) * 4
    corners, faces_of = np.unique(np.column_stack([spots, normals, light]), axis=0, return_inverse=True)
    triangles = faces_of.ravel()[faces].reshape(-1, 3)
    flat = (triangles[:, 0] == triangles[:, 1]) | (triangles[:, 1] == triangles[:, 2]) | (triangles[:, 0] == triangles[:, 2])
    triangles = triangles[~flat]
    # Number the corners in the order they are used: the file packs smaller.
    order, first = np.unique(triangles.ravel(), return_index=True)
    order = order[np.argsort(first)]
    renumber = np.empty(len(corners), np.int64)
    renumber[order] = np.arange(len(order))
    return corners[order], renumber[triangles]


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    model.build((0, 0), 0, scale=1, fine=False)
    bpy.context.view_layer.update()
    parts = {}
    for o in list(bpy.data.objects):
        if o.type in ("MESH", "CURVE"):
            parts.setdefault((o["group"], o.data.materials[0].name), []).append(o)
    whole = {key: join(objects) for key, objects in sorted(parts.items())}
    shade = bake(whole.values())

    head, body, total = [], [], 0
    for (group, paint), o in whole.items():
        corners, triangles = numbers(o)
        head.append({"group": group, "paint": paint, "corners": len(corners), "triangles": len(triangles)})
        delta = np.diff(corners[:, :3], axis=0, prepend=0)
        step = np.diff(triangles.ravel(), prepend=0)
        assert np.abs(delta).max() < 32768
        body += [column.astype("<i2").tobytes() for column in delta.T]
        body += [column.astype("i1").tobytes() for column in corners[:, 3:6].T]
        body += [corners[:, 6].astype("u1").tobytes(), step.astype("<i4").tobytes()]
        total += len(triangles)
    paints = {n: {"color": c, "rough": r} for n, (c, r) in model.COLORS.items()}
    paints |= {n: {"color": c, "glow": g} for n, (c, g) in model.LIGHTS.items()}
    top = json.dumps({"step": STEP, "paints": paints, "shade": [SHADE, REACH], "meshes": head}, separators=(",", ":")).encode() + b"\n"
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_bytes(gzip.compress(top + b"".join(body) + shade.tobytes(), 9, mtime=0))
    print(f"{total} triangles, {OUT.stat().st_size / 1000:.0f} kB")


if __name__ == "__main__":
    main()
