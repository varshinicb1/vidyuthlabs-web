# NanoX web model

`public/models/nanox.glb` is the NanoX strip of the product renders, used by the sensor catalogue. Its back carries the
VidyuthLabs logo and name.

Rebuild (Python 3.13, Node):

```bash
pip install bpy
python scripts/models/export.py Inter-Medium.otf /tmp/models front_emblem.stl
npx @gltf-transform/cli optimize /tmp/models/nanox.glb public/models/nanox.glb \
  --compress meshopt --simplify false --palette false --instance false
```

The file carries shapes and material names only. The materials are in `src/components/three/materials.ts`.
AnalyteX itself is no longer shipped as a model: the homepage plays pre-rendered frames (`scripts/film`).
