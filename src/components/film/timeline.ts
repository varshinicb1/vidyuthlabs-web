/**
 * How scrolling maps to the film.
 *
 * The film (scripts/film) is a sequence of numbered stills. The page is cut into
 * "beats", one text panel each. Every beat rests on one still while its text is
 * read, and the film plays between two rests.
 */

/** Frames in the full sequence, 0 to 280. */
export const FRAME_COUNT = 281;

/** The still each beat rests on. */
export const RESTS = [0, 60, 96, 132, 176, 236, 280];

export const BEAT_COUNT = RESTS.length;

/** Half the length of a rest, in beats. */
const REST = 0.09;

const smooth = (x: number) => x * x * (3 - 2 * x);

/** Frame (fractional) at a position in beats, 0 to BEAT_COUNT - 1. */
export function frameAt(position: number): number {
  const p = Math.min(Math.max(position, 0), BEAT_COUNT - 1);
  const beat = Math.min(Math.floor(p), BEAT_COUNT - 2);
  const x = Math.min(Math.max((p - beat - REST) / (1 - 2 * REST), 0), 1);
  // Part linear, part eased: no jolt at a rest, no rush in the middle.
  const eased = 0.6 * x + 0.4 * smooth(x);
  return RESTS[beat] + (RESTS[beat + 1] - RESTS[beat]) * eased;
}

/** Opacity of a beat's text. Two neighbours are never visible together. */
export function panelOpacity(beat: number, position: number): number {
  if (beat === 0 && position <= 0) return 1;
  if (beat === BEAT_COUNT - 1 && position >= beat) return 1;
  return Math.min(Math.max((0.48 - Math.abs(position - beat)) / 0.12, 0), 1);
}

/** Progress of the scan on the phone screen in frame n (window.draw in scripts/film/screens.mjs). */
export function scanAt(n: number): number {
  const t = Math.min(Math.max((n / 40 - 5.5) / 1.35, 0), 1);
  const eased = Math.min(t / 0.5, 1);
  return 0.35 * eased * eased * (3 - 2 * eased) + 0.65 * Math.min(t / 0.52, 1);
}
