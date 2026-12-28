"""Real-world pictures (uses.py output) to WebP: encode_uses.py <folder with water, soil, food, fish, strips .png> public/uses"""
import sys
from pathlib import Path
from PIL import Image

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
for name in ("water", "soil", "food", "fish"):
    im = Image.open(src / f"{name}.png").convert("RGB")
    im.save(out / f"{name}-1600.webp", quality=88, method=6)
    im.resize((800, 600), Image.LANCZOS).save(out / f"{name}-800.webp", quality=86, method=6)

# The strips sit on pure black: crop the empty margin and lift the exposure, keeping black at 0.
lift = [min(255, round(255 * (i / 255 * 1.32) ** 0.95)) for i in range(256)]
im = Image.open(src / "strips.png").convert("RGB").point(lift * 3)
im.crop((0, 310, 1600, 1190)).resize((1200, 660), Image.LANCZOS).save(out / "strips.webp", quality=90, method=6)
