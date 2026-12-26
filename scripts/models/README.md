# Homepage 3D models

`public/models/analytex.glb` is made from the AnalyteX V2 Li enclosure CAD (the STL files of the
enclosure kit of 23 December 2026). `public/models/nanox.glb` is the NanoX strip of the product renders.
No circuit board or other inside part is in either file.

Rebuild (Python 3.13, Node):

```bash
pip install bpy
python scripts/models/export.py <enclosure-kit>/cad Inter-Medium.otf /tmp/models
for f in analytex nanox; do
  npx @gltf-transform/cli optimize /tmp/models/$f.glb public/models/$f.glb \
    --compress meshopt --simplify false --palette false --instance false
done
```

The files carry shapes and material names only. The materials are in `src/components/story/materials.ts`.
