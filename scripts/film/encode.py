"""Turns the rendered frames into the WebP files the page loads.

    python scripts/film/encode.py <frames> <rests> public/film

<frames>  0000.png to 0280.png, the full sequence
<rests>   the same names at 2000 px, only the frames in RESTS (src/components/film/timeline.ts)
Output:   l/NNN.webp every frame, s/NNN.webp every second frame at 800 px, rest/<beat>.webp
"""
import os
import sys
from concurrent.futures import ThreadPoolExecutor

from PIL import Image

RESTS = [0, 60, 96, 132, 176, 236, 280]
frames, rests, out = sys.argv[1:4]
for name in ("l", "s", "rest"):
    os.makedirs(os.path.join(out, name), exist_ok=True)


def save(image, name, quality):
    image.save(os.path.join(out, name), quality=quality, method=6, use_sharp_yuv=True)


def sequence(name):
    n = int(name[:4])
    image = Image.open(os.path.join(frames, name)).convert("RGB")
    save(image, f"l/{n:03}.webp", 92)
    if n % 2 == 0:
        save(image.resize((800, 800), Image.LANCZOS), f"s/{n:03}.webp", 88)


def rest(beat):
    path = os.path.join(rests, f"{RESTS[beat]:04}.png")
    if os.path.exists(path):
        save(Image.open(path).convert("RGB"), f"rest/{beat}.webp", 95)


with ThreadPoolExecutor(4) as pool:
    list(pool.map(sequence, sorted(f for f in os.listdir(frames) if f.endswith(".png"))))
    list(pool.map(rest, range(len(RESTS))))
