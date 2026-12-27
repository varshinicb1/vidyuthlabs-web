import { FRAME_COUNT, RESTS } from './timeline';

const BASE = '/film';

/** One still per beat at double size, shown while the film rests. */
export const restUrl = (beat: number) => `${BASE}/rest/${beat}.webp`;

/**
 * Loads the film's stills, coarse to fine: after the first few requests the
 * whole film can already be scrubbed, and the frames in between fill in.
 */
export class FrameLoader {
  private readonly frames = new Map<number, HTMLImageElement>();
  private readonly queue: number[] = [];
  private readonly step: number;
  private readonly dir: string;
  private stopped = false;

  constructor(small: boolean, private readonly onFrame: () => void) {
    this.dir = `${BASE}/${small ? 's' : 'l'}`;
    this.step = small ? 2 : 1;
    const seen = new Set<number>();
    const add = (n: number) => {
      if (n < FRAME_COUNT && n % this.step === 0 && !seen.has(n)) {
        seen.add(n);
        this.queue.push(n);
      }
    };
    RESTS.forEach(add);
    for (const stride of [16, 8, 4, 2, 1]) {
      for (let n = 0; n < FRAME_COUNT; n += stride) add(n);
    }
  }

  start(parallel = 6) {
    for (let i = 0; i < parallel; i++) this.next();
  }

  stop() {
    this.stopped = true;
  }

  private next() {
    const n = this.queue.shift();
    if (n === undefined || this.stopped) return;
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      this.frames.set(n, image);
      this.onFrame();
      this.next();
    };
    image.onerror = () => this.next();
    image.src = `${this.dir}/${String(n).padStart(3, '0')}.webp`;
  }

  /** The loaded frame closest to n. */
  nearest(n: number): HTMLImageElement | undefined {
    const at = Math.round(n / this.step) * this.step;
    for (let d = 0; d < FRAME_COUNT; d += this.step) {
      const hit = this.frames.get(at - d) ?? this.frames.get(at + d);
      if (hit) return hit;
    }
    return undefined;
  }
}
