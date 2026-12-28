import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, Check, FlaskConical, Pipette, Play } from 'lucide-react';
import { BEAT_COUNT, FRAME_COUNT, frameAt, panelOpacity, RESTS, scanAt } from './timeline';
import { FrameLoader, restUrl } from './frames';
import './film.css';

/** How closely the picture follows the scroll position: the time to cover two thirds of the way. */
const FOLLOW_MS = 28;

interface Beat {
  id: string;
  label?: string;
  title: string;
  text: string;
  /** What the picture shows, for the version without motion. */
  alt: string;
  widget?: ReactNode;
}

const STEPS: [icon: ReactNode, label: string][] = [
  [<FlaskConical aria-hidden />, 'Prepare in the kit tube'],
  [<Pipette aria-hidden />, 'Add the sample'],
  [<Play aria-hidden />, 'Start the test'],
];

/** The scan as drawn in the app: one clear peak. */
const SCAN = 'M0 62 C30 60 46 58 62 57 S92 54 102 50 S122 6 134 6 S158 48 170 52 S210 58 240 57';

function ScanWidget() {
  return (
    <div className="glass film-widget">
      <div className="film-widget-row">
        <span>Scanning</span>
        <span className="tabular-nums" data-scan-percent>0%</span>
      </div>
      <svg viewBox="0 0 240 68" className="film-scan" aria-hidden="true">
        <path d={SCAN} pathLength={1} className="film-scan-track" />
        <path d={SCAN} pathLength={1} className="film-scan-line" data-scan-line />
      </svg>
    </div>
  );
}

function ResultWidget() {
  return (
    <div className="glass film-widget">
      <div className="film-widget-row">
        <span>Lead in water</span>
        <span className="film-alert">Above limit</span>
      </div>
      <div className="film-result">
        <strong>12</strong> ppb
      </div>
      <div className="film-gauge" role="img" aria-label="Example: 12 ppb, above the limit of 10 ppb">
        <span className="film-gauge-limit" />
        <span className="film-gauge-dot" />
      </div>
      <p className="film-note">Example, not a measurement. Limit 10 ppb (BIS IS 10500, WHO).</p>
    </div>
  );
}

const BEATS: Beat[] = [
  {
    id: 'hero',
    title: 'AnalyteX',
    text: 'A pocket lab for water, soil, food and fish. In development.',
    alt: 'AnalyteX, a small black reader, opened up with its parts floating apart',
  },
  {
    id: 'reader',
    title: 'One reader.',
    text: 'Small enough for a pocket. The same reader for every test.',
    alt: 'The AnalyteX reader, closed',
  },
  {
    id: 'power',
    title: 'Press once.',
    text: 'The ring lights up. AnalyteX is ready.',
    alt: 'AnalyteX switched on, with its gold ring lit',
  },
  {
    id: 'sensor',
    label: 'NanoX',
    title: 'One strip, one question.',
    text: 'Every test has its own disposable sensor strip. Slide it in. No wiring.',
    alt: 'A NanoX sensor strip in the slot of AnalyteX',
  },
  {
    id: 'sample',
    title: 'A small sample.',
    text: 'The app guides every step.',
    alt: 'A drop of sample on the NanoX strip',
    widget: (
      <ol className="glass film-widget film-steps">
        {STEPS.map(([icon, label], i) => (
          <li key={label} data-step={i}>
            <span className="film-step-icon">{icon}</span>
            {label}
            <Check aria-hidden className="film-step-check" />
          </li>
        ))}
      </ol>
    ),
  },
  {
    id: 'analysis',
    title: 'Watch it run.',
    text: 'Follow each scan in the app as it happens.',
    alt: 'A phone beside AnalyteX, showing the scan',
    widget: <ScanWidget />,
  },
  {
    id: 'results',
    title: 'A clear answer.',
    text: 'Read against the limit that matters. A laboratory confirms.',
    alt: 'A phone beside AnalyteX, showing an example result above the limit',
    widget: <ResultWidget />,
  },
];

function Panel({ beat, onRegister }: { beat: Beat; onRegister: () => void }) {
  const hero = beat.id === 'hero';
  // Exactly one <h1> on the page: the hero.
  const Heading = hero ? 'h1' : 'h2';
  return (
    <>
      {beat.label && <p className="film-label">{beat.label}</p>}
      <Heading className={hero ? 'film-title film-title-hero' : 'film-title'}>{beat.title}</Heading>
      {hero && <p className="film-tagline">The lab in your hand.</p>}
      <p className="film-text">{beat.text}</p>
      {beat.widget}
      {hero && (
        <div className="film-actions">
          <button type="button" onClick={onRegister} className="button button-gold">Register interest</button>
          <a href="#reader" className="button glass film-how" data-how>
            See how it works <ArrowDown aria-hidden />
          </a>
        </div>
      )}
    </>
  );
}

/** The story without motion: a still beside each text. */
function StillStory({ onRegister }: { onRegister: () => void }) {
  return (
    <section aria-label="How AnalyteX works" className="film-still-story">
      {BEATS.map((beat, i) => (
        <div key={beat.id} id={beat.id} className="film-pin film-pin-still">
          <div className="film-copy">
            <div className="film-panel"><Panel beat={beat} onRegister={onRegister} /></div>
          </div>
          <div className="film-stage">
            <img src={restUrl(i)} alt={beat.alt} width={2000} height={2000} loading={i ? 'lazy' : 'eager'} />
          </div>
        </div>
      ))}
    </section>
  );
}

/**
 * The film: a pinned stage whose picture follows the scroll position, and one
 * text panel per beat in a column of its own, so text never covers the picture.
 */
export function Film({ onRegister }: { onRegister: () => void }) {
  const [calm] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  return calm ? <StillStory onRegister={onRegister} /> : <ScrollFilm onRegister={onRegister} />;
}

function ScrollFilm({ onRegister }: { onRegister: () => void }) {
  const section = useRef<HTMLElement>(null!);
  const canvas = useRef<HTMLCanvasElement>(null!);
  const rests = useRef<HTMLDivElement>(null!);

  useEffect(() => {
    const root = section.current;
    const view = canvas.current;
    const stage = view.parentElement!;
    const context = view.getContext('2d', { alpha: false })!;
    const panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')];
    const dots = [...root.querySelectorAll<HTMLElement>('[data-dot]')];
    const steps = [...root.querySelectorAll<HTMLElement>('[data-step]')];
    const stills = [...rests.current.querySelectorAll('img')];
    const percent = root.querySelector<HTMLElement>('[data-scan-percent]')!;
    const line = root.querySelector<SVGPathElement>('[data-scan-line]')!;

    let request = 0;
    let shown = -1; // frame on screen
    let last = 0; // time of the update before this one, 0 after a pause
    let lastTarget = -1;
    let drawn = '';

    const schedule = () => {
      request ||= requestAnimationFrame(update);
    };
    const { saveData = false } = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection ?? {};
    const small = saveData || view.clientWidth * Math.min(window.devicePixelRatio, 2) < 900;
    const loader = new FrameLoader(small, saveData, (n) => {
      if (Math.abs(n - shown) < 40) schedule();
    });

    // Never more pixels than the frames have: the compositor scales the canvas for free.
    const resize = () => {
      const side = Math.min(Math.round(view.clientWidth * window.devicePixelRatio), small ? 800 : 1200);
      if (view.width !== side) {
        view.width = view.height = side;
        drawn = '';
      }
      schedule();
    };

    /** Writes to the page only what has changed: every write costs a style pass. */
    const written = new Map<string, string>();
    const write = (key: string, value: string, apply: (value: string) => void) => {
      if (written.get(key) === value) return;
      written.set(key, value);
      apply(value);
    };

    /** Draws the film at a frame between two stills by blending them, so slow scrolling glides. */
    function draw(n: number) {
      const [from, to, mix] = loader.around(n);
      const a = loader.picture(from);
      const b = loader.picture(to);
      const blend = Math.round(mix * 8) / 8;
      if (a && b) {
        const key = blend === 1 ? `${to}` : blend === 0 ? `${from}` : `${from}+${blend}`;
        if (key === drawn) return;
        context.drawImage(blend === 1 ? b : a, 0, 0, view.width, view.height);
        if (blend > 0 && blend < 1) {
          context.globalAlpha = blend;
          context.drawImage(b, 0, 0, view.width, view.height);
          context.globalAlpha = 1;
        }
        drawn = key;
        return;
      }
      const near = loader.nearest(n);
      if (near === undefined || drawn === `${near}`) return;
      context.drawImage(loader.picture(near)!, 0, 0, view.width, view.height);
      drawn = `${near}`;
    }

    function update(now: number) {
      request = 0;
      const box = root.getBoundingClientRect();
      const travel = box.height - window.innerHeight;
      if (box.bottom < -window.innerHeight && shown === FRAME_COUNT - 1) return;
      const position = (Math.min(Math.max(-box.top / travel, 0), 1)) * (BEAT_COUNT - 1);
      const target = frameAt(position);

      // Follow the scroll closely: only the steps of a mouse wheel are rounded off.
      // Once the page stands still, settle on a whole frame.
      const aim = target === lastTarget ? loader.settle(target) : target;
      if (shown < 0 || Math.abs(aim - shown) > 60) shown = aim;
      else shown += (aim - shown) * (1 - Math.exp(-(last ? Math.min(now - last, 50) : 16) / FOLLOW_MS));
      if (Math.abs(aim - shown) < 0.05) shown = aim;
      const moving = shown !== loader.settle(target) || target !== lastTarget;
      lastTarget = target;
      last = moving ? now : 0;
      if (moving) schedule();

      loader.moveTo(shown);
      draw(shown);

      stills.forEach((still, beat) => {
        const near = Math.abs(position - beat) < 0.8;
        if (near && !still.src) {
          still.src = restUrl(beat);
          still.decode().then(() => {
            still.dataset.ready = '';
            schedule();
          }, () => {});
        }
        write(`still${beat}`, shown === RESTS[beat] && 'ready' in still.dataset ? '1' : '0', (v) => (still.style.opacity = v));
      });

      panels.forEach((panel, beat) => {
        const opacity = panelOpacity(beat, position);
        write(`opacity${beat}`, opacity.toFixed(3), (v) => (panel.style.opacity = v));
        if (opacity > 0) {
          write(`move${beat}`, ((beat - position) * 48).toFixed(1), (v) => (panel.style.transform = `translate3d(0, ${v}px, 0)`));
        }
        write(`inert${beat}`, String(opacity < 0.5), (v) => (panel.inert = v === 'true'));
        write(`dot${beat}`, String(Math.round(position) === beat), (v) => (dots[beat].dataset.active = v));
      });

      // The close-up runs out of the picture on the left: fade it over a longer way there.
      const close = Math.min(Math.max(1 - Math.abs(shown - 168) / 32, 0) * 2, 1);
      write('close', close.toFixed(2), (v) => stage.style.setProperty('--close', v));

      const step = position < 3.75 ? 0 : position < 4.05 ? 1 : 2;
      steps.forEach((item, i) => {
        write(`step${i}`, i < step ? 'done' : i === step ? 'now' : 'next', (v) => (item.dataset.state = v));
      });
      const scan = scanAt(shown);
      write('percent', `${Math.round(scan * 100)}%`, (v) => (percent.textContent = v));
      write('line', (1 - scan).toFixed(3), (v) => (line.style.strokeDashoffset = v));
    }

    resize();
    loader.start();
    const observer = new ResizeObserver(resize);
    observer.observe(view);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      loader.stop();
      observer.disconnect();
      cancelAnimationFrame(request);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  /** Scrolls to where a beat rests. */
  const goTo = (beat: number) => {
    const box = section.current.getBoundingClientRect();
    const travel = box.height - window.innerHeight;
    window.scrollTo({ top: window.scrollY + box.top + (travel * beat) / (BEAT_COUNT - 1), behavior: 'smooth' });
  };

  return (
    <section
      ref={section}
      id="how"
      aria-label="How AnalyteX works"
      className="film"
      onClick={(e) => {
        if ((e.target as Element).closest('[data-how]')) {
          e.preventDefault();
          goTo(1);
        }
      }}
    >
      <div className="film-pin">
        <div className="film-copy">
          {BEATS.map((beat) => (
            <div key={beat.id} data-panel className="film-panel" style={{ opacity: beat.id === 'hero' ? 1 : 0 }}>
              <Panel beat={beat} onRegister={onRegister} />
            </div>
          ))}
        </div>
        <div className="film-stage" aria-hidden="true">
          <canvas ref={canvas} />
          <div ref={rests}>
            {BEATS.map((beat) => <img key={beat.id} alt="" decoding="async" />)}
          </div>
        </div>
        <div className="film-dots">
          {BEATS.map((beat, i) => (
            <button key={beat.id} type="button" data-dot onClick={() => goTo(i)} aria-label={`Go to ${beat.title}`} />
          ))}
        </div>
      </div>
    </section>
  );
}
