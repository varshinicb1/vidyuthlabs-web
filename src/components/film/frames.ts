import { FRAME_COUNT, RESTS } from './timeline';

const BASE = '/film';

/** One still per beat at double size, shown while the film rests. */
export const restUrl = (beat: number) => `${BASE}/rest/${beat}.webp`;

/** Every so many frames one stays decoded, so that a fast fling always has a picture near by. */
const KEY_STRIDE = 20;
/** Frames kept ready around the one on screen: in the direction of travel, and behind. */
const AHEAD = 14;
const BEHIND = 5;

/**
 * Keeps the film ready to draw. The files load coarse to fine, so the whole film
 * can be scrubbed early. They are decoded off the main thread and only around the
 * frame on screen: decoded, the full sequence would not fit in a phone's memory.
 */
export class FrameLoader {
  private readonly files = new Map<number, Blob>();
  private readonly pictures = new Map<number, ImageBitmap>();
  private readonly decoding = new Set<number>();
  private readonly queue: number[] = [];
  private readonly abort = new AbortController();
  private readonly step: number;
  private readonly dir: string;
  private at = 0;
  private forward = true;

  constructor(small: boolean, saveData: boolean, private readonly onPicture: (n: number) => void) {
    this.dir = `${BASE}/${small ? 's' : 'l'}`;
    this.step = saveData ? 2 : 1;
    const seen = new Set<number>();
    const add = (n: number) => {
      if (n < FRAME_COUNT && n % this.step === 0 && !seen.has(n)) {
        seen.add(n);
        this.queue.push(n);
      }
    };
    RESTS.forEach(add);
    for (const stride of [KEY_STRIDE, 10, 4, 2, 1]) {
      for (let n = 0; n < FRAME_COUNT; n += stride) add(n);
    }
  }

  start(parallel = 6) {
    for (let i = 0; i < parallel; i++) void this.load();
  }

  stop() {
    this.abort.abort();
    this.pictures.forEach((picture) => picture.close());
    this.pictures.clear();
  }

  private async load() {
    const { signal } = this.abort;
    for (let n = this.queue.shift(); n !== undefined && !signal.aborted; n = this.queue.shift()) {
      try {
        const answer = await fetch(`${this.dir}/${String(n).padStart(3, '0')}.webp`, { signal });
        if (!answer.ok) continue;
        this.files.set(n, await answer.blob());
        if (this.wanted(n)) void this.decode(n);
      } catch {
        // a missing frame: its neighbours stand in
      }
    }
  }

  private wanted(n: number) {
    const ahead = this.forward ? n - this.at : this.at - n;
    return n % KEY_STRIDE === 0 || (ahead <= AHEAD * this.step && ahead >= -BEHIND * this.step);
  }

  private async decode(n: number) {
    const file = this.files.get(n);
    if (!file || this.pictures.has(n) || this.decoding.has(n)) return;
    this.decoding.add(n);
    try {
      const picture = await createImageBitmap(file);
      if (this.abort.signal.aborted || !this.wanted(n)) picture.close();
      else {
        this.pictures.set(n, picture);
        this.onPicture(n);
      }
    } catch {
      this.files.delete(n);
    } finally {
      this.decoding.delete(n);
    }
  }

  /** Decodes what comes next and lets go of what is far behind. */
  moveTo(n: number) {
    const at = this.settle(n);
    if (at === this.at && this.pictures.size) return;
    if (at !== this.at) this.forward = at > this.at;
    this.at = at;
    this.pictures.forEach((picture, k) => {
      if (!this.wanted(k)) {
        picture.close();
        this.pictures.delete(k);
      }
    });
    const side = this.forward ? this.step : -this.step;
    for (let i = 0; i <= AHEAD; i++) void this.decode(at + i * side);
    for (let i = 1; i <= BEHIND; i++) void this.decode(at - i * side);
  }

  /** The decoded frame closest to n. */
  nearest(n: number): number | undefined {
    let best: number | undefined;
    for (const k of this.pictures.keys()) {
      if (best === undefined || Math.abs(k - n) < Math.abs(best - n)) best = k;
    }
    return best;
  }

  picture(n: number): ImageBitmap | undefined {
    return this.pictures.get(n);
  }

  /** The frame closest to n that exists, to come to a stop on. */
  settle(n: number) {
    return Math.round(n / this.step) * this.step;
  }

  /** The two frames around n and how far it is from the first to the second. */
  around(n: number): [from: number, to: number, mix: number] {
    const from = Math.floor(n / this.step) * this.step;
    return [from, Math.min(from + this.step, FRAME_COUNT - 1), (n - from) / this.step];
  }
}
