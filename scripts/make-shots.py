"""Cut the project captures into the sizes the site uses.

    python3 scripts/make-shots.py CAPTURES [name ...]

CAPTURES is a folder of full-size PNG captures of the real apps, named as in
SHOTS below. AGENTS.md says how each one is made. Needs Pillow and NumPy.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "public" / "work"
WIDTHS = (1600, 800)

# Output name: capture, and the box to keep (left, top, right, bottom).
SHOTS = {
    "rover": ("rover.jpg", (330, 360, 1930, 1360)),
    "sentryd": ("sentryd.png", (0, 0, 2560, 1600)),
    "sentryd-card": ("sentryd.png", (478, 0, 2560, 1249)),
    "lunar-navigator": ("lunar-navigator.png", (0, 0, 2880, 1800)),
    "lunar-navigator-card": ("lunar-navigator.png", (740, 214, 2880, 1498)),
    "recurse": ("recurse.png", (0, 0, 2560, 1600)),
    "recurse-card": ("recurse.png", (70, 180, 2503, 1640)),
    "argus": ("argus.png", (0, 0, 2460, 1380)),
    "argus-globe": ("argus-globe.png", (0, 0, 1600, 1000)),
    "argus-card": ("argus-globe.png", (310, 100, 1590, 868)),
    "switch-vis": ("switch-vis.png", (0, 0, 2560, 1600)),
    "switch-vis-card": ("switch-vis.png", (510, 610, 2090, 1558)),
    "ks-light": ("ks-light.png", (0, 0, 2040, 1275)),
    "ks-light-card": ("ks-light.png", (20, 284, 1440, 1136)),
    "bagley": ("bagley.png", (0, 0, 2880, 1800)),
    "bagley-card": ("bagley.png", (600, 610, 2200, 1570)),
}

# Our whiteboard, photographed at an angle: the four corners of what to keep, from
# the top left, clockwise. They leave out the names and addresses on the board.
BOARDS = {
    "rover-plan": ("whiteboard.jpg", ((250, 378), (1805, 340), (1812, 1276), (142, 1178)), (1600, 880)),
    "rover-sketch": ("sketch.jpg", ((258, 818), (905, 818), (905, 1034), (258, 1034)), (1600, 534)),
}
FLOOR = np.array([17, 19, 19])  # the page behind the picture


def straighten(photo, corners, size):
    """The coefficients Pillow wants for a perspective transform."""
    rows, values = [], []
    for (u, v), (x, y) in zip(((0, 0), (size[0], 0), size, (0, size[1])), corners):
        rows += [(u, v, 1, 0, 0, 0, -x * u, -x * v), (0, 0, 0, u, v, 1, -y * u, -y * v)]
        values += [x, y]
    flat = np.linalg.solve(np.array(rows, float), np.array(values, float))
    return photo.transform(size, Image.Transform.PERSPECTIVE, tuple(flat), Image.Resampling.BICUBIC)


def invert(photo):
    """Turn marker on a white board into chalk on a dark one."""
    x = np.asarray(photo).astype(float)
    # What the board looks like without ink: the brightest color around each spot.
    small = photo.resize((photo.width // 4, photo.height // 4), Image.LANCZOS)
    board = small.filter(ImageFilter.MaxFilter(25)).filter(ImageFilter.GaussianBlur(14)).resize(photo.size, Image.BICUBIC)
    ink = np.clip(1 - x / np.maximum(np.asarray(board), 1), 0, 1)
    amount = np.clip((ink.max(axis=2, keepdims=True) - 0.13) / 0.3, 0, 1)
    amount = amount * amount * (3 - 2 * amount)
    hue = 1 - ink / np.maximum(ink.max(axis=2, keepdims=True), 1e-3)
    chalk = 255 * (0.62 + 0.38 * hue / np.maximum(hue.max(axis=2, keepdims=True), 1e-3))
    return Image.fromarray(np.uint8(FLOOR * (1 - amount) + chalk * amount))


def main(captures, only):
    for name, (source, corners, size) in BOARDS.items():
        if only and name not in only:
            continue
        photo = invert(straighten(Image.open(captures / source).convert("RGB"), corners, size))
        for width in WIDTHS:
            small = photo.resize((width, round(size[1] * width / size[0])), Image.LANCZOS)
            small.save(OUT / f"{name}-{width}.webp", quality=80, method=6)
        print(f"{name:22} {size[0]}x{size[1]}")
    for name, (source, box) in SHOTS.items():
        if only and name not in only:
            continue
        shot = Image.open(captures / source).convert("RGB").crop(box)
        for width in WIDTHS:
            height = round(shot.height * width / shot.width)
            shot.resize((width, height), Image.LANCZOS).save(OUT / f"{name}-{width}.webp", quality=84, method=6)
        print(f"{name:22} {box[2] - box[0]}x{box[3] - box[1]}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), sys.argv[2:])
