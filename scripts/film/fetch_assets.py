"""Downloads the CC0 models, surfaces and skies of the real-world scenes (uses.py).

    python scripts/film/fetch_assets.py <assets dir>

From Poly Haven (polyhaven.com, CC0) and the Khronos glTF sample assets (BarramundiFish by
Microsoft, CC0). Each asset goes into a directory of its own.
"""
import json
import os
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

MODELS = ["metal_jug", "lemon", "wooden_cutting_board", "wooden_bowl_01", "wooden_bowl_02", "wooden_spoon", "brass_pot_01",
          "food_ginger_01", "food_lime_01", "trowel_01", "seeding_tray_01", "weed_plant_02", "periwinkle_plant", "potted_plant_04",
          "shrub_sorrel_01", "garden_gloves_01", "plastic_crate_01", "plastic_crate_02", "wooden_crate_01", "lifebuoy", "planter_box_01"]
SURFACES = ["marble_01", "farm_soil", "wood_table_worn", "wood_table_001", "dark_wooden_planks", "weathered_planks", "brown_mud_leaves_01"]
SKIES = ["brown_photostudio_02", "farm_field", "simons_town_harbour", "small_harbor_01", "studio_country_hall", "bell_park_pier", "dry_orchard_meadow"]
FISH = "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/BarramundiFish/glTF-Binary/BarramundiFish.glb"
root = sys.argv[1]


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "blender-scene-builder"}), timeout=120) as r:
        return r.read()


def save(url, *path):
    path = os.path.join(root, *path)
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        data = get(url)
        with open(path, "wb") as f:
            f.write(data)


def fetch(job):
    kind, name = job
    try:
        files = json.loads(get(f"https://api.polyhaven.com/files/{name}"))
        if kind == "model":
            g = files["gltf"]["2k"]["gltf"]
            save(g["url"], name, name + ".gltf")
            for rel, f in g["include"].items():
                assert ".." not in rel and not rel.startswith("/")
                save(f["url"], name, *rel.split("/"))
        elif kind == "surface":
            for part in ("Diffuse", "nor_gl", "Rough", "Displacement"):
                if part in files:
                    save(files[part]["2k"]["jpg"]["url"], name, part + ".jpg")
        else:
            save(files["hdri"]["4k"]["hdr"]["url"], name, name + ".hdr")
    except Exception as e:
        print("FAILED", name, repr(e))


jobs = [("model", n) for n in MODELS] + [("surface", n) for n in SURFACES] + [("sky", n) for n in SKIES]
with ThreadPoolExecutor(6) as pool:
    list(pool.map(fetch, jobs))
save(FISH, "BarramundiFish", "BarramundiFish.glb")
