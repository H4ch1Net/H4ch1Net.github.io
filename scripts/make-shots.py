"""Cut the project captures into the sizes the site uses.

    python3 scripts/make-shots.py CAPTURES

CAPTURES is a folder of full-size PNG captures of the real apps, named as in
SHOTS below. AGENTS.md says how each one is made. Needs Pillow.
"""

import sys
from pathlib import Path

from PIL import Image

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


def main(captures):
    for name, (source, box) in SHOTS.items():
        shot = Image.open(captures / source).convert("RGB").crop(box)
        for width in WIDTHS:
            height = round(shot.height * width / shot.width)
            shot.resize((width, height), Image.LANCZOS).save(OUT / f"{name}-{width}.webp", quality=84, method=6)
        print(f"{name:22} {box[2] - box[0]}x{box[3] - box[1]}")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
