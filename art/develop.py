"""Turn the renders from route.py into the files in public/render/.

    python art/develop.py renders/ [name ...]
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "public" / "render"
WIDTHS = {
    "hero": (2400, 1800, 1200),
    "hero-phone": (1170, 780),
    "home": (2400, 1800, 1200),
}


def develop(photo):
    """Add the soft halo a lens gives a bright light, then fine grain, which
    keeps the dark gradients from showing bands."""
    pixels = np.asarray(photo).astype(np.float32)
    bright = Image.fromarray(np.clip((pixels - 120) * 1.9, 0, 255).astype(np.uint8))
    for radius, strength in ((photo.width / 480, 0.30), (photo.width / 110, 0.20)):
        halo = np.asarray(bright.filter(ImageFilter.GaussianBlur(radius))).astype(np.float32)
        pixels = 255 - (255 - pixels) * (255 - halo * strength) / 255
    pixels += np.random.default_rng(1).normal(0, 1.1, pixels.shape[:2])[..., None]
    return Image.fromarray(np.clip(pixels, 0, 255).astype(np.uint8))


def main(renders, *names):
    OUT.mkdir(parents=True, exist_ok=True)
    for name in names or WIDTHS:
        widths = WIDTHS[name]
        photo = develop(Image.open(renders / f"{name}.png").convert("RGB"))
        for width in widths:
            small = photo.resize((width, round(photo.height * width / photo.width)), Image.LANCZOS)
            small.save(OUT / f"{name}-{width}.avif", quality=74, speed=3)
            small.save(OUT / f"{name}-{width}.webp", quality=86, method=6)


if __name__ == "__main__":
    main(Path(sys.argv[1]), *sys.argv[2:])
