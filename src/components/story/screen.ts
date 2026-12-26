import * as THREE from 'three';

/**
 * The phone's screen: the Insight app's scan and result pages, drawn on a
 * canvas. The numbers are the example from the page copy, and the screen says so.
 */
const W = 390;
const H = 844;
const K = 2.4;
const FONT = '"Inter Variable", Inter, sans-serif';
const INK = '#111214';
const GREY = '#53555b';
const RED = '#c8322b';
const GOLD = '#b88a44';

/** Example scan: a gentle baseline with one clean peak. */
const signal = (x: number) => 0.1 + 0.1 * x + 0.68 * Math.exp(-(((x - 0.56) / 0.085) ** 2)) + 0.05 * Math.exp(-(((x - 0.2) / 0.06) ** 2));

export function createScreen() {
  const canvas = document.createElement('canvas');
  canvas.width = W * K;
  canvas.height = H * K;
  const g = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  let drawn = '';

  const text = (t: string, x: number, y: number, size: number, weight: number, colour: string, align: CanvasTextAlign = 'left') => {
    g.font = `${weight} ${size}px ${FONT}`;
    g.fillStyle = colour;
    g.textAlign = align;
    g.fillText(t, x, y);
  };
  const card = (x: number, y: number, w: number, h: number, r: number, colour: string) => {
    g.fillStyle = colour;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  };

  /** `scan` 0..1 draws the curve, `result` 0..1 brings the result in. */
  const draw = (scan: number, result: number) => {
    const key = `${Math.round(scan * 120)}/${Math.round(result * 40)}`;
    if (key === drawn) return;
    drawn = key;
    g.setTransform(K, 0, 0, K, 0, 0);
    g.globalAlpha = 1;
    g.fillStyle = '#e4e4e8';
    g.fillRect(0, 0, W, H);
    text('9:41', 40, 38, 16, 600, INK);
    card(330, 26, 24, 12, 4, INK);
    text('Lead in water', 24, 108, 30, 700, INK);
    text('Example, not a measurement', 24, 134, 15, 450, GREY);

    // result card (above the scan, so the scan slides down to make room)
    const top = 160;
    const room = 232 * result;
    if (result > 0) {
      g.globalAlpha = result;
      card(16, top, W - 32, 216, 22, '#ffffff');
      text('12', 36, top + 86, 76, 700, INK);
      text('ppb', 128, top + 86, 24, 500, GREY);
      card(238, top + 34, 116, 34, 17, '#fbe9e7');
      text('Above limit', 296, top + 57, 15, 600, RED, 'center');
      // scale 0 to 20 ppb: limit at 10, the result's range around 12
      const x = (v: number) => 36 + (v / 20) * 318;
      card(x(0), top + 132, 318, 8, 4, '#e6e6e9');
      card(x(10.8), top + 128, x(13.2) - x(10.8), 16, 8, 'rgba(200,50,43,.28)');
      card(x(12) - 4, top + 124, 8, 24, 4, RED);
      card(x(10) - 1, top + 118, 2, 36, 1, INK);
      text('Limit 10', x(10), top + 182, 15, 600, INK, 'center');
      text('0', x(0), top + 182, 15, 450, GREY);
      text('20', x(20), top + 182, 15, 450, GREY, 'right');
      g.globalAlpha = 1;
    }

    // scan card
    const y0 = top + room;
    const tall = 100 * (1 - result); // the scan has the page to itself until there is a result
    card(16, y0, W - 32, 292 + tall, 22, '#ffffff');
    text(scan < 1 ? 'Scanning' : 'Scan complete', 36, y0 + 40, 18, 600, INK);
    text(`${Math.round(scan * 100)}%`, W - 36, y0 + 40, 18, 500, GREY, 'right');
    const px = (x: number) => 36 + x * 318;
    const py = (v: number) => y0 + 262 + tall - v * (200 + tall);
    g.strokeStyle = '#ececef';
    g.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(36, y0 + 262 + tall - i * (62 + tall / 4));
      g.lineTo(354, y0 + 262 + tall - i * (62 + tall / 4));
      g.stroke();
    }
    if (scan > 0) {
      const trace = () => {
        g.beginPath();
        for (let i = 0; i <= 160 * scan; i++) g.lineTo(px(i / 160), py(signal(i / 160)));
      };
      trace();
      g.lineTo(px(scan), y0 + 262 + tall);
      g.lineTo(px(0), y0 + 262 + tall);
      const fill = g.createLinearGradient(0, y0 + 60, 0, y0 + 262 + tall);
      fill.addColorStop(0, 'rgba(184,138,68,.30)');
      fill.addColorStop(1, 'rgba(184,138,68,0)');
      g.fillStyle = fill;
      g.fill();
      trace();
      g.strokeStyle = GOLD;
      g.lineWidth = 3.5;
      g.lineJoin = g.lineCap = 'round';
      g.stroke();
      if (scan < 1) {
        g.fillStyle = GOLD;
        g.beginPath();
        g.arc(px(scan), py(signal(scan)), 7, 0, 7);
        g.fill();
      }
    }

    // next step
    const y1 = y0 + 308 + tall;
    if (y1 < H - 60) {
      card(16, y1, W - 32, 84, 22, '#ffffff');
      text(result > 0.5 ? 'Next step' : 'AnalyteX connected', 36, y1 + 36, 17, 600, INK);
      text(result > 0.5 ? 'Confirm with a laboratory' : 'Keep the strip in place', 36, y1 + 60, 15, 450, GREY);
    }
    card(W / 2 - 66, H - 16, 132, 5, 3, INK);
    texture.needsUpdate = true;
  };
  return { texture, draw, redraw: () => { drawn = ''; } };
}
