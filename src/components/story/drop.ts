import * as THREE from 'three';
import { clamp01, ramp } from './timeline';

/**
 * The sample drop. A sphere and a drop sitting on a surface are the same shape
 * family, a spherical cap: a full sphere has contact radius 0. So one mesh can
 * fall, touch and spread, with its volume kept constant throughout.
 */
const R = 0.2; // radius while falling
const VOLUME = (4 / 3) * Math.PI * R ** 3;
const SPREAD = 0.36; // contact radius at rest, inside the printed window (0.4)
const RINGS = 40;
const SEGMENTS = 72;

export function createDropGeometry() {
  const g = new THREE.BufferGeometry();
  const n = (RINGS + 1) * (SEGMENTS + 1);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const index: number[] = [];
  for (let i = 0; i < RINGS; i++) {
    for (let j = 0; j < SEGMENTS; j++) {
      const a = i * (SEGMENTS + 1) + j;
      const b = a + SEGMENTS + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  g.setIndex(index);
  return g;
}

/** Height of the cap with contact radius `a` that holds `v`: solves pi h (3a² + h²) / 6 = v. */
function capHeight(a: number, v: number) {
  let h = Math.cbrt((6 * v) / Math.PI);
  for (let i = 0; i < 12; i++) h -= (h * (3 * a * a + h * h) - (6 * v) / Math.PI) / (3 * a * a + 3 * h * h);
  return h;
}

/** Shapes the drop for story position `s`; z is up from the strip. Returns false when there is none. */
export function shapeDrop(g: THREE.BufferGeometry, s: number): boolean {
  const FALL = 2.62;
  const TOUCH = 2.86;
  if (s < FALL || s > 4) return false;
  const fall = clamp01((s - FALL) / (TOUCH - FALL));
  const land = clamp01((s - TOUCH) / 0.3);
  // spreads fast, overshoots a little, settles
  const spread = land === 0 ? 0 : 1 - Math.exp(-6 * land) * Math.cos(9 * land);
  const grow = ramp(s, FALL, FALL + 0.08);
  const a = SPREAD * spread;
  const h = capHeight(a, VOLUME * grow ** 3 + 1e-6);
  const radius = (a * a + h * h) / (2 * h);
  const lift = 2.6 * (1 - fall * fall);
  const stretch = 1 + 0.12 * fall * (1 - Math.min(land * 8, 1));
  const end = Math.acos(THREE.MathUtils.clamp((radius - h) / radius, -1, 1)); // polar angle of the rim

  const p = g.attributes.position as THREE.BufferAttribute;
  const q = g.attributes.normal as THREE.BufferAttribute;
  let k = 0;
  for (let i = 0; i <= RINGS; i++) {
    const t = (i / RINGS) * end;
    for (let j = 0; j <= SEGMENTS; j++, k++) {
      const u = (j / SEGMENTS) * 2 * Math.PI;
      const nx = Math.sin(t) * Math.cos(u);
      const ny = Math.sin(t) * Math.sin(u);
      const nz = Math.cos(t);
      p.setXYZ(k, nx * radius, ny * radius, (nz * radius + h - radius) * stretch + lift);
      q.setXYZ(k, nx, ny, nz);
    }
  }
  p.needsUpdate = q.needsUpdate = true;
  return true;
}
