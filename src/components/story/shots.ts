import * as THREE from 'three';
import { ramp } from './timeline';

/**
 * One pose per story section. The stage is a 12 x 12 box (1 unit = 10 mm at
 * scale 1) that Story.tsx fits into the free part of the window, so a pose
 * reads the same on a phone and on a wide screen.
 *
 * `focus` is the point of the object, in its own coordinates, that sits at `at`.
 */
export interface Pose {
  focus: [number, number, number];
  at: [number, number, number];
  rot: [number, number, number];
  scale: number;
}
/** `again`: where the device comes back from, for a shot that it spends out of view. */
interface Shot { device: Pose; again?: Pose; strip?: Pose; phone: Pose }


const pose = (at: Pose['at'], rot: Pose['rot'], scale = 1, focus: Pose['focus'] = [0, 0, 1.28]): Pose => ({ at, rot, scale, focus });

const PI = Math.PI;
/** Centre of the sample window of a strip that is fully inserted. */
export const CELL: Pose['focus'] = [0, 6.34, 1.7];
const EMBLEM: Pose['focus'] = [0, 1.4, 2.56];
export const PHONE_AWAY = pose([4, -44, -2], [0.3, -0.9, 0.1], 0.7, [0, 0, 0]);
const RESULT: Pose['focus'] = [0, 2.6, 0.4];

const WIDE: Shot[] = [
  /* hero          */ { device: pose([0, -1.5, 0], [0.1, 0.52, -0.05], 0.96), phone: PHONE_AWAY },
  /* sensor        */ { device: pose([-17, 5, -8], [0.3, 1.2, 0.4], 0.98), again: pose([1, 17, -3], [-0.7, 0, PI - 0.5], 0.98), strip: pose([0, 0, 0], [-0.85, 0.12, PI - 0.72], 3.5, [0, 0, 0]), phone: PHONE_AWAY },
  /* insertion     */ { device: pose([0.1, 1.5, 0], [-0.86, 0, PI - 0.5], 1, [0, 1.4, 1.28]), phone: PHONE_AWAY },
  /* sample        */ { device: pose([-1.0, -2.9, 0], [-0.86, 0, PI - 0.2], 2.0, CELL), phone: PHONE_AWAY },
  /* analysis      */ { device: pose([-2.7, -0.7, -2], [0.06, 0.5, 0], 0.86), phone: pose([2.6, -0.2, 1.5], [0, -0.32, 0], 0.66, [0, 0, 0]) },
  /* mobile        */ { device: pose([-4.2, -0.6, -6], [0.06, 0.75, 0], 0.86), phone: pose([0.5, 0, 1.5], [0, -0.22, 0.02], 0.74, [0, 0, 0]) },
  /* results       */ { device: pose([0, -2.9, -9], [-0.1, 0, 0], 0.76), phone: pose([0, 0, 1.5], [-0.24, 0.3, 0.06], 1.42, RESULT) },
  /* applications  */ { device: pose([0, -2.9, 0], [-0.3, 0, 0], 0.76), phone: PHONE_AWAY },
  /* why us        */ { device: pose([-0.6, 1.0, 0], [-0.7, 0.16, 0.36], 1.55, EMBLEM), phone: PHONE_AWAY },
  /* target market */ { device: pose([-2.6, -0.3, 0], [-0.5, 0.0, 0.2], 0.82), phone: pose([2.7, 0, -0.4], [-0.5, 0, 0.2], 0.62, [0, 0, 0]) },
  /* team          */ { device: pose([0, -1.0, 0], [0.08, 0.62, -0.03], 0.92), phone: PHONE_AWAY },
];

/** Below the lg breakpoint the text sits under the stage, not beside it, so some shots stand back. */
const STACKED: Shot[] = WIDE.map((shot, i) => ({ ...shot, ...({
  0: { device: pose([0, -1.9, 0], [0.1, 0.52, -0.05], 0.84) },
  3: { device: pose([-0.4, -2.9, 0], [-0.86, 0, PI - 0.2], 1.7, CELL) },
  6: { phone: pose([0, 0.1, 1.5], [-0.05, 0.26, 0.03], 0.79, [0, 0, 0]) },
  8: { device: pose([-0.3, 0.6, 0], [-0.62, 0.16, 0.3], 1.12, EMBLEM) },
  // the team list fills the window
  10: { device: pose([0, 34, 0], [0.08, 0.62, -0.03], 0.92) },
} as Record<number, Partial<Shot>>)[i] }));

export const STRIP_ALONE = WIDE[1].strip!;

const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();
const e = new THREE.Euler();
const f = new THREE.Vector3();

/** Places `o` between two poses. */
export function setPose(o: THREE.Object3D, a: Pose, b: Pose, t: number) {
  qa.setFromEuler(e.set(...a.rot));
  qb.setFromEuler(e.set(...b.rot));
  o.quaternion.slerpQuaternions(qa, qb, t);
  o.scale.setScalar(THREE.MathUtils.lerp(a.scale, b.scale, t));
  f.set(...a.focus).lerp(new THREE.Vector3(...b.focus), t);
  f.multiplyScalar(o.scale.x).applyQuaternion(o.quaternion);
  o.position.set(...a.at).lerp(new THREE.Vector3(...b.at), t).sub(f);
}

/** The two shots around `s` and the blend; every shot is held while its text is read. */
export function shotsAt(s: number, stacked: boolean) {
  const shots = stacked ? STACKED : WIDE;
  const i = Math.min(Math.floor(s), shots.length - 2);
  return { a: shots[i], b: shots[i + 1], t: ramp(s - i, 0.22, 0.82) };
}
