"""Work out the route in the rover's own program.

    git clone https://github.com/H4ch1Net/NCAS26-RedGiant-Jarvis
    python art/trace.py NCAS26-RedGiant-Jarvis

Runs jarvis.py, unchanged, in that repo's simulator and takes the list of moves
it saves for the way home. Then it replays that list, out and back, with every
turn ending where the program asks. The simulator's own path is not used: its
rover has no momentum, so each turn stops short and the error adds up, which the
real rover's correction pass takes care of.

Writes the moves to src/content/route.json for the live scene and the map, and
the path of a light fixed 60 mm in front of the wheels to art/route.json for the
renders.
"""

import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
LIGHT_AHEAD = 60  # mm
TICK = 0.02  # seconds, the same as the program's loop
TURN_RATE = 150  # degrees a second


def undo(move):
    """invert_move() from jarvis.py."""
    kind, value = move
    return ("drive", -value) if kind == "drive" else ("turnR" if kind == "turnL" else "turnL", 0)


def replay(moves, start=(0, 0, 0, 0)):
    """Time, x, y and heading (counterclockwise) for each tick of a run."""
    t, x, y, heading = start
    steps = [start]
    for kind, value in moves:
        if kind == "drive":
            way, left = math.copysign(1, value), abs(value)
            while left > 0:
                # The program slows down over the last 600 mm.
                step = min(left, max(120, 300 * min(1, left / 600)) * TICK)
                left -= step
                x += way * step * math.cos(math.radians(heading))
                y += way * step * math.sin(math.radians(heading))
                t += TICK
                steps.append((t, x, y, heading))
        else:
            goal = heading + (90 if kind == "turnL" else -90)
            while heading != goal:
                heading += max(-TURN_RATE * TICK, min(TURN_RATE * TICK, goal - heading))
                t += TICK
                steps.append((t, x, y, heading))
        t += 0.35  # it waits while the motors brake
        steps.append((t, x, y, heading))
    return steps


def main(repo):
    sys.path.insert(0, str(repo / "sim"))
    from run import run_program

    world = run_program(str(repo / "jarvis" / "jarvis.py"))
    moves = [tuple(move) for move in world.globals["path"]]
    out = replay(moves)
    back = replay([undo(move) for move in reversed(moves)], out[-1])

    points, home = [], 0
    for i, (t, x, y, heading) in enumerate(out + back):
        turn = math.radians(heading)
        spot = (t, x + LIGHT_AHEAD * math.cos(turn), y + LIGHT_AHEAD * math.sin(turn))
        if i == len(out):
            home = len(points)
        if not points or math.hypot(spot[1] - points[-1][1], spot[2] - points[-1][2]) >= 8:
            points.append(spot)

    rows = [[round(t, 2), round(x), round(y)] for t, x, y in points]
    (HERE / "route.json").write_text(json.dumps({"home": home, "points": rows}, separators=(",", ":")) + "\n")
    listed = [[kind, value] if kind == "drive" else [kind] for kind, value in moves]
    (HERE.parent / "src" / "content" / "route.json").write_text(json.dumps(listed, separators=(",", ":")) + "\n")
    print(f"{len(moves)} moves, {len(rows)} points, ends at {back[-1][1]:.0f}, {back[-1][2]:.0f}")


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
