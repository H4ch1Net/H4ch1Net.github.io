"""Turn the renders from switch.py into the files in public/render/.

    python art/develop.py renders/
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "public" / "render"
WIDTHS = {"hero": (2400, 1800, 1200), "hero-phone": (1170, 780), "close": (2400, 1800, 1200)}


def load(path):
    return np.asarray(Image.open(path).convert("RGB")).astype(np.float32)


def grain(shape):
    """Fine film grain. It keeps the dark gradients from showing bands."""
    return np.random.default_rng(1).normal(0, 1.1, shape[:2])[..., None]


def save(pixels, name, widths):
    picture = Image.fromarray(np.clip(pixels, 0, 255).astype(np.uint8))
    for width in widths:
        size = (width, round(picture.height * width / picture.width))
        small = picture.resize(size, Image.LANCZOS)
        small.save(OUT / f"{name}-{width}.avif", quality=62, speed=3)
        small.save(OUT / f"{name}-{width}.webp", quality=80, method=6)


def main(renders):
    OUT.mkdir(parents=True, exist_ok=True)
    for name, widths in WIDTHS.items():
        photo = load(renders / f"{name}.png")
        save(photo + grain(photo.shape), name, widths)

    # Two renders never have quite the same noise. Keep only the pixels where
    # the lights changed, so nothing else moves when the page swaps them.
    photo = load(renders / "hero.png")
    for group in "ab":
        dark = load(renders / f"hero-off-{group}.png")
        change = np.abs(dark - photo).max(axis=2)
        mask = Image.fromarray(np.clip((change - 5) * 20, 0, 255).astype(np.uint8))
        mask = mask.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(6))
        mix = np.asarray(mask).astype(np.float32)[..., None] / 255
        save(photo + (dark - photo) * mix + grain(photo.shape), f"hero-off-{group}", WIDTHS["hero"])


if __name__ == "__main__":
    main(Path(sys.argv[1]))
