"""A model of the team's rover, built from photos of the real one.

Used by route.py. Sizes are in millimeters: x is forward, y is to the rover's
left, z is up, and the origin is on the floor between the two drive wheels.
"""

import math

import bpy

import bmesh
from mathutils import Matrix, Vector

STUD = 8  # the distance between two holes in a LEGO beam

COLORS = {
    # name: color, roughness
    "white": ((0.70, 0.69, 0.66), 0.28),
    "gray": ((0.30, 0.32, 0.34), 0.32),
    "dark": ((0.07, 0.075, 0.08), 0.35),
    "black": ((0.012, 0.012, 0.013), 0.3),
    "rubber": ((0.014, 0.014, 0.015), 0.62),
    "red": ((0.50, 0.012, 0.012), 0.25),
    "blue": ((0.008, 0.085, 0.42), 0.28),
    "lens": ((0.018, 0.0005, 0.001), 0.06),
    "screen": ((0.24, 0.29, 0.27), 0.12),
}

LIGHTS = {
    # name: color, strength
    "lit": ((0.02, 0.9, 0.25), 2.5),
    "sensor light": ((0.10, 0.12, 1.0), 160),
}


class Rover:
    def __init__(self, scale, fine=True):
        self.fine = fine  # False makes the lighter model that the website draws live
        self.group = "body"
        self.root = bpy.data.objects.new("rover", None)
        self.root.scale = (scale,) * 3
        bpy.context.scene.collection.objects.link(self.root)
        self.paint = {}

    # Materials ---------------------------------------------------------

    def material(self, name):
        if name not in self.paint:
            m = bpy.data.materials.new(name)
            m.use_nodes = True
            surface = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
            if name in LIGHTS:
                color, strength = LIGHTS[name]
                surface.inputs["Base Color"].default_value = (0, 0, 0, 1)
                surface.inputs["Emission Color"].default_value = (*color, 1)
                surface.inputs["Emission Strength"].default_value = strength
            else:
                color, rough = COLORS[name]
                surface.inputs["Base Color"].default_value = (*color, 1)
                surface.inputs["Roughness"].default_value = rough
            self.paint[name] = m
        return self.paint[name]

    # Shapes ------------------------------------------------------------

    def place(self, data, paint, matrix, name="part"):
        data.materials.append(self.material(paint))
        o = bpy.data.objects.new(name, data)
        bpy.context.scene.collection.objects.link(o)
        o.parent = self.root
        o["group"] = self.group
        o.matrix_local = matrix
        return o

    def box(self, at, size, paint, turn=(0, 0, 0), bevel=1.2, taper=1.0):
        """A box with soft edges. `taper` narrows its front end."""
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            narrow = taper if v.co.x > 0 else 1
            v.co = Vector((v.co.x * size[0], v.co.y * size[1] * narrow, v.co.z * size[2] * narrow))
        if bevel:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=3 if self.fine else 1, profile=0.5, affect="EDGES")
        mesh = bpy.data.meshes.new("box")
        bm.to_mesh(mesh)
        return self.place(mesh, paint, Matrix.Translation(at) @ rotation(turn))

    def rod(self, start, end, radius, paint, sides=24, bevel=0.5):
        start, end = Vector(start), Vector(end)
        if not self.fine:
            sides, bevel = max(8, sides // 2), bevel if radius > 6 else 0
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=sides, radius1=radius, radius2=radius, depth=(end - start).length)
        if bevel:
            rims = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-4]
            bmesh.ops.bevel(bm, geom=rims, offset=bevel, segments=2 if self.fine else 1, affect="EDGES")
        for f in bm.faces:
            f.smooth = abs(f.normal.z) < 0.5
        mesh = bpy.data.meshes.new("rod")
        bm.to_mesh(mesh)
        return self.place(mesh, paint, Matrix.Translation((start + end) / 2) @ facing(end - start))

    def axle(self, start, end, paint="black"):
        """A LEGO cross axle."""
        start, end = Vector(start), Vector(end)
        frame = Matrix.Translation((start + end) / 2) @ facing(end - start)
        for wide, thin in ((4.7, 1.8), (1.8, 4.7)):
            bm = bmesh.new()
            bmesh.ops.create_cube(bm, size=1)
            bmesh.ops.scale(bm, vec=(wide, thin, (end - start).length), verts=bm.verts)
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.4, segments=2 if self.fine else 1, affect="EDGES")
            mesh = bpy.data.meshes.new("axle")
            bm.to_mesh(mesh)
            self.place(mesh, paint, frame)

    def flat(self, outlines, thick, paint, matrix, bevel=0.35):
        """A flat part cut from a sheet: the first outline is the edge, the rest are holes."""
        curve = bpy.data.curves.new("flat", "CURVE")
        curve.dimensions, curve.fill_mode = "2D", "BOTH"
        curve.extrude, curve.bevel_depth, curve.bevel_resolution = thick / 2 - bevel, bevel, 2 if self.fine else 0
        for outline in outlines:
            spline = curve.splines.new("POLY")
            spline.points.add(len(outline) - 1)
            for p, (x, y) in zip(spline.points, outline):
                p.co = (x, y, 0, 1)
            spline.use_cyclic_u = True
        return self.place(curve, paint, matrix)

    def beam(self, start, end, holes, paint, thick=7.6):
        """A straight Technic beam with its row of holes, from the first hole to
        the last. `holes` is the direction the holes point in."""
        start, end = Vector(start), Vector(end)
        along = end - start
        length = along.length
        x = along.normalized()
        z = (Vector(holes) - Vector(holes).dot(x) * x).normalized()
        y = z.cross(x)
        frame = Matrix((x, y, z)).transposed().to_4x4()
        r, round_ = 3.75, 12 if self.fine else 6
        edge = [(-r * math.sin(a), r * math.cos(a)) for a in arc(0, math.pi, round_)]
        edge += [(length + r * math.sin(a), -r * math.cos(a)) for a in arc(0, math.pi, round_)]
        count = round(length / STUD)
        cuts = [ring(2.55, i * length / count, 20 if self.fine else 10) for i in range(count + 1)]
        return self.flat([edge, *cuts], thick, paint, Matrix.Translation(start) @ frame)

    def bent(self, points, holes, paint):
        for a, b in zip(points, points[1:]):
            self.beam(a, b, holes, paint)

    def pin(self, at, direction, paint="blue", length=9):
        d = Vector(direction).normalized()
        at = Vector(at)
        self.rod(at - d * length / 2, at + d * length / 2, 2.5, paint, 16)
        self.rod(at + d * (length / 2 - 1.2), at + d * length / 2, 3.0, paint, 16, 0.3)

    def gear(self, at, teeth, thick, paint):
        """A spur gear whose axle points along y."""
        outer = teeth / 2 + 0.9
        edge = []
        for t in range(teeth):
            for part, r in ((0.0, outer - 2), (0.22, outer - 1.8), (0.38, outer), (0.62, outer), (0.78, outer - 1.8)):
                a = 2 * math.pi * (t + part) / teeth
                edge.append((r * math.cos(a), r * math.sin(a)))
        cuts = [ring(2.4)] + [
            [(x + (outer * 0.55) * math.cos(a), y + (outer * 0.55) * math.sin(a)) for x, y in ring(2.4)]
            for a in arc(0, 2 * math.pi, 5)[:-1]
        ]
        self.flat([edge, *cuts], thick, paint, Matrix.Translation(at) @ Matrix.Rotation(math.pi / 2, 4, "X"))

    def cable(self, points, radius=2.1):
        curve = bpy.data.curves.new("cable", "CURVE")
        curve.dimensions, curve.bevel_depth, curve.bevel_resolution = "3D", radius, 4 if self.fine else 1
        curve.resolution_u = 16 if self.fine else 6
        spline = curve.splines.new("NURBS")
        spline.points.add(len(points) - 1)
        for p, at in zip(spline.points, points):
            p.co = (*at, 1)
        spline.use_endpoint_u, spline.order_u = True, 4
        self.place(curve, "black", Matrix())

    # Parts -------------------------------------------------------------

    def wheel(self, side):
        """Tire with a cut tread on a spoked rim."""
        radius, half, around = 28.5, 14, 180 if self.fine else 120
        profile = [(-half, 19), (-half, 24.5), (-half + 1.6, 27.2), (-half + 3.6, 28.2)]
        profile += [(w, radius) for w in (-9, -6.2, -3.4, -1.0, 1.0, 3.4, 6.2, 9)]
        profile += [(half - 3.6, 28.2), (half - 1.6, 27.2), (half, 24.5), (half, 19)]
        bm = bmesh.new()
        rows = []
        for i in range(around):
            row = []
            for j, (w, r) in enumerate(profile):
                shift = i * 180 / around + abs(w) * 0.55
                if 3 <= j <= len(profile) - 4 and (shift % 9 < 1.6 or j in (7, 8)):
                    r -= 1.3
                a = 2 * math.pi * i / around
                row.append(bm.verts.new((r * math.cos(a), w, r * math.sin(a))))
            rows.append(row)
        for i in range(around):
            for j in range(len(profile) - 1):
                f = bm.faces.new((rows[i][j], rows[i][j + 1], rows[i - 1][j + 1], rows[i - 1][j]))
                f.smooth = j < 2 or j > len(profile) - 4
        mesh = bpy.data.meshes.new("tire")
        bm.to_mesh(mesh)
        y = 67 * side
        self.place(mesh, "rubber", Matrix.Translation((0, y, radius)))
        for a, b, r in ((-13, -11, 19.4), (11, 13, 19.4)):
            self.flat(
                [ring(r, sides=48), ring(r - 2.6, sides=48)],
                b - a,
                "gray",
                Matrix.Translation((0, y + (a + b) / 2, radius)) @ Matrix.Rotation(math.pi / 2, 4, "X"),
            )
        self.rod((0, y - 5, radius), (0, y + 5, radius), 17.5, "gray", 48)
        self.rod((0, y - 14, radius), (0, y + 14, radius), 5, "gray")
        for k in range(6):
            a = k * math.pi / 3
            self.box(
                (11 * math.cos(a), y + 9 * side, radius + 11 * math.sin(a)), (14, 4, 4), "gray", (0, -math.degrees(a), 0), 0.8
            )
        self.axle((0, y - 26 * side, radius), (0, y + 16 * side, radius))

    def drive_motor(self, side):
        """A large motor: its hub is low at the front and turns the wheel by a gear."""
        y = 36 * side
        hub, top = Vector((31, y, 21)), Vector((-40, y, 84))
        d = (hub - top).normalized()
        tilt = math.degrees(math.atan2(-d.z, d.x))
        at = lambda t, dx=0, dz=0: tuple(top.lerp(hub, t) + Vector((dx, 0, dz)))
        self.box(at(0.16), (34, 25, 36), "gray", (0, tilt, 0), 3)
        self.box(at(0.40), (42, 38, 34), "gray", (0, tilt, 0), 5, 0.86)
        self.box(at(0.42, 3, 4), (30, 30, 35), "white", (0, tilt, 0), 4, 0.8)
        self.box(at(0.58), (26, 32, 27), "gray", (0, tilt, 0), 4, 0.72)
        self.box(at(0.80), (38, 15, 17), "gray", (0, tilt, 0), 3)
        self.rod((hub.x, y - 7.4, hub.z), (hub.x, y + 7.4, hub.z), 11, "gray", 40)
        for edge in (-1, 1):
            self.rod((hub.x, y + edge * 7.6, hub.z), (hub.x, y + edge * 11.4, hub.z), 11.6, "red", 40)
            for k in range(6):
                a = k * math.pi / 3
                spot = (hub.x + 7 * math.cos(a), y + edge * 11.6, hub.z + 7 * math.sin(a))
                self.rod(spot, (spot[0], spot[1] + edge * 0.5, spot[2]), 2.3, "dark", 12, 0)
        self.axle((hub.x, y - 14, hub.z), (hub.x, y + 24 * side, hub.z))
        self.gear((hub.x, y + 17 * side, hub.z), 16, 7, "gray")
        self.gear((hub.x - 15.5, y + 17 * side, hub.z + 4.5), 16, 7, "dark")
        self.gear((0, y + 17 * side, 28.5), 16, 7, "black")

    def brick(self):
        """The EV3: sensor ports at the front, buttons, then the screen."""
        x, z = -46, 134
        self.box((x, 0, z - 4), (110, 71, 36), "white", bevel=3)
        self.box((x + 4, 0, z + 15), (98, 66, 8), "white", bevel=2.5)
        self.box((x, 0, z - 20), (100, 60, 6), "gray", bevel=1.5)
        # Front: a gray face with four sockets
        self.box((x + 54, 0, z - 3), (9, 72, 36), "gray", bevel=2)
        self.box((x + 46, 0, z + 16), (22, 68, 7), "gray", (0, 14, 0), 2)
        for k in range(4):
            y = -25.5 + 17 * k
            self.box((x + 57.8, y, z - 1), (2.4, 12.4, 13), "black", bevel=0.6)
            self.box((x + 58.6, y, z + 5.8), (1.6, 5, 2.6), "black", bevel=0.3)
            for pin in range(6):
                self.box((x + 58.9, y - 3.5 + pin * 1.4, z - 5), (0.5, 0.6, 4), "gray", bevel=0)
            self.box((x + 58.7, y, z - 14), (0.6, 9.5, 5.4), "white", bevel=0.2)
            self.box((x + 58.9, y, z - 14), (0.6, 8.7, 4.6), "gray", bevel=0.2)
        # Buttons, with the green light that shows a program is running
        top = z + 19
        diamond = [(20, 0), (11, 15), (-11, 15), (-20, 0), (-11, -15), (11, -15)]
        lay = Matrix.Translation((x + 17, 0, top + 0.2)) @ Matrix.Rotation(math.pi / 2, 4, "Z")
        self.flat([diamond], 1.6, "gray", lay)
        self.flat([[(px * 0.86, py * 0.86) for px, py in diamond]], 1.8, "lit", lay)
        self.box((x + 17, 0, top + 1.2), (11, 11, 2.4), "dark", bevel=0.8)
        for dx, dy, w, h in ((11, 0, 7, 13), (-11, 0, 7, 13), (0, 13, 13, 7), (0, -13, 13, 7)):
            self.box((x + 17 + dx, dy, top + 1.2), (w, h, 2.2), "gray", bevel=1)
        # Screen
        self.box((x - 28, 0, top + 1), (48, 70, 9), "gray", bevel=2.5)
        self.box((x - 28, 0, top + 5.2), (34, 52, 1.6), "dark", bevel=0.5)
        self.box((x - 28, 0, top + 5.8), (30, 47, 1.2), "screen", bevel=0.3)
        # Sides: ribs over the speaker and a row of holes
        for side in (-1, 1):
            for k in range(8):
                self.box((x + 26 - k * 3.6, 35.7 * side, z), (1.5, 1, 17), "gray", bevel=0.3)
            for k in range(3):
                spot = Vector((x - 22 - k * STUD, 35 * side, z - 12))
                self.rod(spot, spot + Vector((0, side * 1, 0)), 2.6, "dark", 20, 0)

    def frame(self):
        """Beams that hold the motors, the brick and the sensors together."""
        up, left, ahead = (0, 0, 1), (0, 1, 0), (1, 0, 0)
        self.beam((13, -60, 105), (13, 52, 105), up, "white")
        self.beam((6, -44, 95), (6, 44, 95), ahead, "gray")
        self.beam((-4, -44, 97), (-4, 44, 97), up, "gray")
        self.beam((-96, -44, 100), (-96, 44, 100), up, "gray")
        for side in (-1, 1):
            self.beam((-160, 58 * side, 92), (-24, 58 * side, 97), left, "gray")
            self.beam((-72, 66 * side, 90), (0, 66 * side, 96), left, "gray")
            self.beam((-104, 24 * side, 106), (4, 24 * side, 106), left, "gray")
            self.bent([(-24, 50 * side, 98), (8, 50 * side, 92), (22, 50 * side, 78)], left, "gray")
            self.beam((-162, 50 * side, 14), (-162, 50 * side, 86), left, "gray")
            self.bent([(-150, 62 * side, 90), (-170, 62 * side, 82), (-170, 62 * side, 40)], left, "white")
            self.beam((-46, 60 * side, 34), (-46, 60 * side, 74), left, "gray")
            for x in (-88, -76, -8):
                self.pin((x, 71 * side, 91), left)
            for spot in ((13, 44 * side, 109), (13, 20 * side, 109)):
                self.pin(spot, up)
            self.pin((13, 58 * side, 105), left, length=16)
        self.beam((-150, -40, 84), (-150, 40, 84), up, "gray")
        self.beam((-166, -36, 74), (-166, 36, 74), ahead, "white")
        # Caster: a ball in a socket
        self.rod((-184, 0, 20), (-184, 0, 74), 4, "gray")
        ball = bpy.data.meshes.new("ball")
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=32 if self.fine else 16, v_segments=20 if self.fine else 10, radius=13)
        for f in bm.faces:
            f.smooth = True
        bm.to_mesh(ball)
        self.place(ball, "gray", Matrix.Translation((-184, 0, 13)))

    def skirt(self):
        """Tank tread around the sides and back, which keeps samples inside."""
        for side in (-1, 1):
            for k in range(19):
                t = k / 18
                x = -48 - t * 112
                z = 36 - 15 * t - 7 * math.sin(math.pi * t)
                lean = 9 * (0.5 - t) * 2
                self.box((x, 57 * side, z), (5.4, 4, 27), "black", (0, lean, 0), 0.7)
                self.box((x, 59.5 * side, z), (2.4, 4, 25), "black", (0, lean, 0), 0.6)
        for k in range(17):
            self.box((-164, -52 + k * 6.5, 20), (4, 5.4, 27), "black", bevel=0.7)

    def distance_sensor(self):
        """Two round eyes on the front. The program never reads it."""
        at = Vector((50, -8, 74))
        self.box(at + Vector((-16, 0, 4)), (30, 27, 25), "white", bevel=3)
        self.box(at + Vector((-6, 0, 1)), (16, 62, 23), "gray", bevel=5)
        self.box(at + Vector((-15, 0, 17)), (15, 12, 0.8), "red", bevel=0.2)
        self.box(at + Vector((-15, 0, 17.3)), (13.4, 10.4, 0.8), "white", bevel=0.2)
        self.box(at + Vector((5, 0, -1)), (11, 40, 19), "black", bevel=3)
        for y in (-22, 22):
            eye = at + Vector((0, y, -1))
            self.rod(eye, eye + Vector((14, 0, 0)), 14, "black", 48, 1.6)
            self.rod(eye + Vector((13.4, 0, 0)), eye + Vector((14.6, 0, 0)), 11, "dark", 48, 0.3)
            self.rod(eye + Vector((14.2, 0, 0)), eye + Vector((14.8, 0, 0)), 8.6, "red", 40, 0.2)
            self.rod(eye + Vector((14.4, 0, 0)), eye + Vector((15.0, 0, 0)), 7.6, "lens", 40, 0.2)
            self.rod(eye + Vector((14.6, 0, 0)), eye + Vector((15.4, 0, 0)), 4.6, "black", 24, 0.2)
        self.beam((20, -28, 92), (20, 12, 92), (1, 0, 0), "gray")

    def color_sensor(self):
        """Hangs in front of the right wheel and looks at the floor."""
        left = (0, 1, 0)
        self.beam((-24, -72, 104), (52, -72, 78), left, "gray")
        self.bent([(44, -80, 80), (76, -80, 70), (88, -80, 50)], left, "white")
        self.bent([(48, -64, 82), (78, -64, 70), (90, -64, 48)], left, "white")
        self.box((84, -72, 34), (22, 24, 40), "white", bevel=3)
        self.box((94, -72, 27), (9, 24, 34), "gray", bevel=2.5)
        self.box((84, -72, 13), (20, 20, 6), "gray", bevel=2)
        self.rod((84, -72, 9.4), (84, -72, 10.4), 5, "sensor light", 24, 0)
        for spot in ((52, -86, 77), (86, -86, 54), (40, -58, 86)):
            self.pin(spot, left, length=14)

    def claw(self):
        """A smaller motor on the left that swings a frame out."""
        up, x, y = (0, 0, 1), 2, 76
        self.box((x, y, 112), (30, 25, 42), "gray", bevel=2.5)
        self.box((x + 3, y, 74), (27, 24, 38), "white", bevel=3)
        self.box((x, y, 53), (24, 21, 8), "gray", bevel=2)
        self.box((x + 14, y - 10, 104), (6, 12, 34), "white", bevel=1.5)
        for k in range(4):
            spot = Vector((x + (8 if k % 2 else -8), y + (7 if k < 2 else -7), 133))
            self.rod(spot, spot + Vector((0, 0, 0.8)), 3, "dark", 20, 0)
        self.axle((x, y, 130), (x, y, 164))
        self.bent([(x, y, 145), (x + 6, y + 56, 145), (x + 26, y + 92, 145)], up, "white")
        rod = Vector((x + 26, y + 92, 0))
        self.axle(rod + Vector((0, 0, 82)), rod + Vector((0, 0, 200)))
        out = Vector((0.18, 0.98, 0)).normalized()
        for z in (161, 101):
            a = rod + Vector((0, 0, z))
            self.bent([a, a + out * 24 + Vector((3, 0, 0)), a + out * 80], up, "gray")
        near, far = rod + out * 28, rod + out * 76
        for post in (near, far):
            self.beam(post + Vector((0, 0, 109)), post + Vector((0, 0, 153)), out.cross(Vector((0, 0, 1))), "gray")
        self.rod(rod + out * 56 + Vector((0, 0, 164)), rod + out * 56 + Vector((0, 0, 174)), 3.6, "red")
        self.rod(rod + out * 56 + Vector((0, 0, 172)), rod + out * 56 + Vector((0, 0, 175)), 5, "red")

    def cables(self):
        self.cable([(11, -8.5, 133), (34, -9, 132), (44, -18, 118), (34, -34, 108), (14, -26, 102), (20, -10, 88)])
        self.cable([(11, 8.5, 133), (38, 8, 130), (46, -8, 114), (36, -40, 106), (10, -44, 100), (-6, -34, 96)])
        self.cable([(-101, 14, 134), (-128, 18, 140), (-132, 34, 116), (-96, 46, 96), (-50, 42, 88)])
        self.cable([(-101, -14, 134), (-124, -18, 138), (-130, -34, 112), (-96, -46, 94), (-50, -42, 88)])
        self.cable([(-101, 4, 134), (-122, 24, 158), (-84, 56, 158), (-34, 58, 140), (-14, 66, 112), (-8, 74, 96)])
        self.cable([(60, -58, 66), (72, -46, 58), (84, -56, 50), (84, -70, 50)], 1.7)


def rotation(degrees):
    x, y, z = (math.radians(d) for d in degrees)
    return Matrix.Rotation(z, 4, "Z") @ Matrix.Rotation(y, 4, "Y") @ Matrix.Rotation(x, 4, "X")


def facing(direction):
    return Vector(direction).to_track_quat("Z", "Y").to_matrix().to_4x4()


def arc(start, end, steps):
    return [start + (end - start) * k / steps for k in range(steps + 1)]


def ring(radius, x=0, sides=20):
    return [(x + radius * math.cos(a), radius * math.sin(a)) for a in arc(0, 2 * math.pi, sides)[:-1]]


def build(at, heading, scale=0.01, fine=True):
    """Put the rover on the floor at `at`, facing `heading` in radians."""
    rover = Rover(scale, fine)
    for side in (-1, 1):
        rover.group = "right wheel" if side < 0 else "left wheel"
        rover.wheel(side)
        rover.group = "body"
        rover.drive_motor(side)
    for part in ("brick", "frame", "skirt", "distance_sensor", "color_sensor", "claw", "cables"):
        getattr(rover, part)()
    rover.root.location = (at[0], at[1], 0)
    rover.root.rotation_euler = (0, 0, heading)
    return rover.root
