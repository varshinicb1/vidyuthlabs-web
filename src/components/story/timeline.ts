import type { Section } from '../../store';

/**
 * Scroll position of the homepage story, counted in sections: 2.0 is "the third
 * section is centred in the window", 2.5 is half way to the next one. It is
 * measured from the sections themselves, so a section can have any height.
 *
 * `target` follows the scrollbar; `now` follows `target` with a little inertia
 * and is what the 3D scene reads on every frame (no React state per frame).
 */
export const timeline = { target: 0, now: 0, passed: false };

export const STORY: Section[] = [
  'hero', 'sensor', 'insertion', 'sample', 'analysis', 'mobile',
  'results', 'applications', 'why-us', 'target-market', 'vision',
];

/** Follows the scroll position; `onSection` gets the section nearest the centre. */
export function trackTimeline(onSection: (id: Section) => void): () => void {
  let centres: number[] = [];

  const read = () => {
    const y = window.scrollY + window.innerHeight / 2;
    const last = centres.length - 1;
    let i = 0;
    while (i < last - 1 && y > centres[i + 1]) i++;
    const s = (y - centres[i]) / (centres[i + 1] - centres[i]);
    timeline.target = Math.min(Math.max(i + s, 0), last);
    timeline.passed = i + s > last + 0.6;
    onSection(STORY[Math.round(timeline.target)]);
  };
  const measure = () => {
    centres = STORY.map((id) => {
      const box = document.getElementById(id)!.getBoundingClientRect();
      return window.scrollY + box.top + box.height / 2;
    });
    read();
  };

  measure();
  timeline.now = timeline.target;
  const resize = new ResizeObserver(measure);
  resize.observe(document.body);
  window.addEventListener('resize', measure);
  window.addEventListener('scroll', read, { passive: true });
  return () => {
    resize.disconnect();
    window.removeEventListener('resize', measure);
    window.removeEventListener('scroll', read);
  };
}

export const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);
/** 0 before a, 1 after b, eased in between. */
export const ramp = (x: number, a: number, b: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
