import * as THREE from 'three';

/** Materials by the names that scripts/models/export.py gives the parts. */

const GOLD = '#d2a052';
// keeps gold from going brown where it reflects the dark side of the studio
const LIFT = { emissive: GOLD, emissiveIntensity: 0.16 };

/** Sensing layer: dark film with fine gold particles, as in the product renders. */
function sensingMaps() {
  const size = 512;
  const colour = document.createElement('canvas');
  const metal = document.createElement('canvas');
  colour.width = colour.height = metal.width = metal.height = size;
  const c = colour.getContext('2d')!;
  const m = metal.getContext('2d')!;
  const film = c.createLinearGradient(0, 0, size, size);
  film.addColorStop(0, '#15161c');
  film.addColorStop(0.5, '#1c1a20');
  film.addColorStop(1, '#111519');
  c.fillStyle = film;
  c.fillRect(0, 0, size, size);
  m.fillStyle = 'rgb(0,90,0)'; // green: roughness, blue: metalness
  m.fillRect(0, 0, size, size);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 620; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 0.9 + rnd() ** 3 * 3.2;
    c.fillStyle = rnd() > 0.4 ? '#e0ad5c' : '#a87a35';
    m.fillStyle = 'rgb(0,70,255)';
    for (const g of [c, m]) {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
  }
  const map = new THREE.CanvasTexture(colour);
  map.colorSpace = THREE.SRGBColorSpace;
  const mr = new THREE.CanvasTexture(metal);
  map.anisotropy = mr.anisotropy = 8;
  return { map, metalnessMap: mr, roughnessMap: mr };
}

const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
const phys = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p);

export function createMaterials() {
  return {
    // AnalyteX
    case: std({ color: '#26272b', metalness: 0.9, roughness: 0.42 }),
    plate: phys({ color: '#050506', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04 }),
    gold: std({ color: GOLD, metalness: 1, roughness: 0.28, ...LIFT }),
    button: std({ color: '#17181a', metalness: 0.3, roughness: 0.42 }),
    print: std({ color: '#b9b9b6', roughness: 0.6 }),
    guide: std({ color: '#0b0b0c', roughness: 0.6 }),
    lamp: std({ color: '#d8dde0', roughness: 0.3, emissive: '#fff1d6', emissiveIntensity: 1 }),
    // NanoX
    ceramic: phys({ color: '#d9d4ca', roughness: 0.5, clearcoat: 0.15, clearcoatRoughness: 0.5 }),
    ink: phys({ color: '#070708', roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.25 }),
    carbon: std({ color: '#17171a', roughness: 0.6 }),
    silver: std({ color: '#c9c9cb', metalness: 1, roughness: 0.36 }),
    contact: std({ color: GOLD, metalness: 1, roughness: 0.26, ...LIFT }),
    goldprint: std({ color: GOLD, metalness: 0.85, roughness: 0.32, ...LIFT }),
    greyprint: std({ color: '#8d8a84', roughness: 0.5 }),
    sensing: phys({ color: '#ffffff', metalness: 1, roughness: 1, clearcoat: 0.4, clearcoatRoughness: 0.15, ...sensingMaps() }),
  } satisfies Record<string, THREE.Material>;
}
export type Materials = ReturnType<typeof createMaterials>;

/** Clone of a model with the site's materials on it (geometry stays shared). */
export function dress(model: THREE.Object3D, materials: Partial<Record<string, THREE.Material>>) {
  const copy = model.clone(true);
  copy.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const name = (o.material as THREE.Material).name;
    o.material = materials[name] ?? o.material;
    o.castShadow = o.receiveShadow = true;
    if (name === 'sensing' && !o.geometry.attributes.uv) planarUv(o.geometry);
  });
  return copy;
}

/** Texture coordinates straight down on the part, for the round sensing layer. */
function planarUv(g: THREE.BufferGeometry) {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const p = g.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[2 * i] = (p.getX(i) - min.x) / (max.x - min.x);
    uv[2 * i + 1] = (p.getY(i) - min.y) / (max.y - min.y);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
