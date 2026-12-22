"""Record the route that the rover's own program drives.

    git clone https://github.com/H4ch1Net/NCAS26-RedGiant-Jarvis
    python art/trace.py NCAS26-RedGiant-Jarvis

Runs jarvis.py, unchanged, in that repo's simulator and follows a light fixed
60 mm in front of the wheels. Writes that to art/route.json for the renders, and
the path of the wheels to src/content/route.json for the map on the rover page.
"""

import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
LIGHT_AHEAD = 60  # mm


def simplify(points, tolerance):
    """Douglas-Peucker: drop points that sit within `tolerance` of a line."""
    (x0, y0), (x1, y1) = points[0], points[-1]
    length = math.hypot(x1 - x0, y1 - y0) or 1
    gaps = [abs((x1 - x0) * (y0 - y) - (x0 - x) * (y1 - y0)) / length for x, y in points]
    worst = max(range(len(points)), key=gaps.__getitem__)
    if gaps[worst] <= tolerance:
        return [points[0], points[-1]]
    return simplify(points[: worst + 1], tolerance)[:-1] + simplify(points[worst:], tolerance)


def main(repo):
    sys.path.insert(0, str(repo / "sim"))
    from run import run_program

    world = run_program(str(repo / "jarvis" / "jarvis.py"))
    light = []
    for ms, x, y, heading in world.trace:
        turn = math.radians(-heading)
        light.append((ms / 1000, x + LIGHT_AHEAD * math.cos(turn), y + LIGHT_AHEAD * math.sin(turn)))

    # The rover turns for home at the end of its last lane, the northernmost
    # point on the west side.
    west = [i for i, step in enumerate(world.trace) if step[1] < 60]
    turnaround = max(west, key=lambda i: world.trace[i][2])

    points, home = [light[0]], 0
    for i, (t, x, y) in enumerate(light):
        if i == turnaround:
            home = len(points)
        if math.hypot(x - points[-1][1], y - points[-1][2]) >= 8:
            points.append((t, x, y))

    rows = [[round(t, 2), round(x), round(y)] for t, x, y in points]
    (HERE / "route.json").write_text(json.dumps({"home": home, "points": rows}, separators=(",", ":")) + "\n")

    wheels = [(round(x), round(y)) for _, x, y, _ in world.trace[::20]]
    half = turnaround // 20
    short = {"out": simplify(wheels[: half + 1], 4), "back": simplify(wheels[half:], 4)}
    out = HERE.parent / "src" / "content" / "route.json"
    out.write_text(json.dumps(short, separators=(",", ":")) + "\n")
    print(f"{len(rows)} points, {len(short['out'])} out and {len(short['back'])} back on the map")


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
