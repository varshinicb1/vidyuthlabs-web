# Homepage film

The homepage story is one continuous Blender (Cycles) shot of AnalyteX, rendered as square frames on
black. `src/components/film` plays the frames with the scroll and lays the text and the glass panels
beside the picture.

| File | What it makes |
|---|---|
| `film.py` | The film: 281 frames, 40 per story beat (opened, closed, on, strip, sample, phone, result) |
| `screens.mjs` | The phone screens shown in the last beats |
| `uses.py` | The stills of water, soil, food, fish and the strips |
| `fetch_assets.py` | The CC0 models, surfaces and skies that `uses.py` needs (Poly Haven, Khronos) |
| `encode.py` | WebP files for `public/film` (large set, small set, sharp stills of each beat) |
| `encode_uses.py` | WebP files for `public/uses` (the real-world pictures and the strips) |

```bash
pip install bpy pillow                     # Python 3.13
node scripts/film/screens.mjs /tmp/screens
python scripts/film/film.py <cad> /tmp/screens /tmp/film --size 1200 --samples 36 --skip-existing
python scripts/film/film.py <cad> /tmp/screens /tmp/rests --size 2000 --samples 64 --frames 0,60,96,132,176,236,280
python scripts/film/encode.py /tmp/film /tmp/rests public/film
python scripts/film/fetch_assets.py /tmp/assets
python scripts/film/uses.py <cad> /tmp/screens /tmp/uses --assets /tmp/assets
```

`<cad>` holds the STL files of the enclosure kit. They are not in this repository.

Keep out of these pictures: the real circuit board (the opened view uses a plain stand-in) and any
part that is not public. Ask before adding one.
