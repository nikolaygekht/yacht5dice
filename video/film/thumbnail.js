/* global document, window, fetch */
// The film's thumbnail: one still, composed for a feed — the question, the Magister, his dice, the
// other six, the two rule sets and the address. Paper and ink, as the film.
import { FACES } from './faces.js';

const cues = await (await fetch('../cues.json')).json();
const INK = '#1F2A44';
const PAPER = '#F4EFE6';
const CARD = '#FFFDF8';
const ACCENT = '#E0662B';
const MUTED = '#5A6175';
const RED = '#C8392F';
const GREEN = '#2E7D4F';
const BLUE = '#2C5BB8';
const NS = 'http://www.w3.org/2000/svg';
const root = document.getElementById('thumb');

function el(tag, attrs = {}, parent = root) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined) e.setAttribute(k, v);
  parent.appendChild(e);
  return e;
}
function text(str, x, y, o, parent = root) {
  const e = el('text', {
    x, y, 'text-anchor': o.anchor ?? 'middle', 'font-family': o.family ?? 'Inter', 'font-weight': o.weight ?? 600,
    'font-size': o.size, fill: o.color ?? INK, 'letter-spacing': o.ls ?? 0,
  }, parent);
  for (const [str2, color] of Array.isArray(str) ? str : [[str, o.color ?? INK]]) {
    const s = el('tspan', { fill: color }, e);
    s.textContent = str2;
  }
  return e;
}

// ---------------------------------------------------------------- paper
const defs = el('defs');
const grain = el('filter', { id: 'grain', x: 0, y: 0, width: '100%', height: '100%' }, defs);
el('feTurbulence', { type: 'fractalNoise', baseFrequency: 0.9, numOctaves: 2, seed: 7 }, grain);
el('feColorMatrix', { type: 'matrix', values: '0 0 0 0 0.12  0 0 0 0 0.16  0 0 0 0 0.27  0 0 0 0.09 0' }, grain);
const vignette = el('radialGradient', { id: 'vignette', cx: 0.5, cy: 0.45, r: 0.75 }, defs);
el('stop', { offset: 0.6, 'stop-color': INK, 'stop-opacity': 0 }, vignette);
el('stop', { offset: 1, 'stop-color': INK, 'stop-opacity': 0.1 }, vignette);
el('rect', { width: 1080, height: 1920, fill: PAPER });

// ---------------------------------------------------------------- a portrait in a badge
let clips = 0;
function face(id, bg, cx, cy, r, ring = 2) {
  const s = (r * 2) / 120;
  const g = el('g', { transform: `translate(${cx - r} ${cy - r}) scale(${s})` });
  const cid = `c${clips++}`;
  el('circle', { cx: 60, cy: 60, r: 60 }, el('clipPath', { id: cid }, defs));
  const inner = el('g', { 'clip-path': `url(#${cid})` }, g);
  el('circle', { cx: 60, cy: 60, r: 60, fill: bg }, inner);
  for (const p of FACES[id]) {
    const { t: tag, fill, stroke, sw, op, fop, cap, dash, ...geo } = p;
    el(tag, {
      ...geo, fill: fill ?? 'none', 'fill-opacity': fop, opacity: op, stroke: stroke ?? 'none',
      'stroke-width': sw, 'stroke-linecap': cap ?? 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': dash,
    }, inner);
  }
  el('circle', { cx: 60, cy: 60, r: 60 - ring / 2, fill: 'none', stroke: INK, 'stroke-width': ring }, g);
  return g;
}

// ---------------------------------------------------------------- a die with its hard shadow
function roundedSquare(sz, r) {
  const h = sz / 2;
  return `M 0 ${-h} H ${h - r} A ${r} ${r} 0 0 1 ${h} ${-h + r} V ${h - r} A ${r} ${r} 0 0 1 ${h - r} ${h}`
    + ` H ${-h + r} A ${r} ${r} 0 0 1 ${-h} ${h - r} V ${-h + r} A ${r} ${r} 0 0 1 ${-h + r} ${-h} Z`;
}
function die(x, y, sz, rot, color, face5 = true) {
  const d = roundedSquare(sz, sz * 0.2);
  el('path', { d, fill: INK, transform: `translate(${x + sz * 0.05} ${y + sz * 0.05}) rotate(${rot})` });
  const g = el('g', { transform: `translate(${x} ${y}) rotate(${rot})` });
  el('path', { d, fill: color, stroke: INK, 'stroke-width': sz * 0.06 }, g);
  const o = sz * 0.26;
  const pips = face5 ? [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] : [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]];
  for (const [a, b] of pips) el('circle', { cx: a * o, cy: b * o, r: sz * 0.09, fill: CARD }, g);
}

// ---------------------------------------------------------------- the composition
text('YACHT DICE GAME', 540, 250, { family: 'Unbounded', weight: 700, size: 40, color: MUTED, ls: 8 });
text('Can you beat', 540, 400, { family: 'Unbounded', weight: 700, size: 96 });
text([['the ', INK], ['Magister', ACCENT], ['?', INK]], 540, 520, { family: 'Unbounded', weight: 700, size: 96 });
// the pen's line under him, ending in its tip
el('path', { d: 'M 300 572 C 440 590 660 586 800 568', fill: 'none', stroke: ACCENT, 'stroke-width': 9, 'stroke-linecap': 'round' });
el('circle', { cx: 800, cy: 568, r: 30, fill: ACCENT, opacity: 0.18 });
el('circle', { cx: 800, cy: 568, r: 11, fill: ACCENT });

const magister = cues.opponents.find((o) => o.id === 'magistr');
// a line drawn round him, the film's line
el('circle', { cx: 540, cy: 930, r: 300, fill: 'none', stroke: INK, 'stroke-width': 5, 'stroke-dasharray': '2 18', 'stroke-linecap': 'round' });
face(magister.id, magister.bg, 540, 930, 270, 2);
// his dice: a Yacht's worth of colour
die(230, 1150, 170, -14, RED);
die(850, 1140, 170, 12, BLUE);
die(745, 1255, 150, -6, GREEN, false);

// the other six
const others = cues.opponents.filter((o) => o.id !== 'magistr');
others.forEach((o, i) => face(o.id, o.bg, 125 + i * 166, 1430, 68, 3));

text([['Classic', INK], ['  ·  ', MUTED], ['C', RED], ['o', GREEN], ['l', BLUE], ['o', GREEN], ['r', RED], ['  ·  7 opponents', MUTED]], 540, 1580, { family: 'Unbounded', weight: 700, size: 44 });
text(cues.end.url, 540, 1680, { size: 50, weight: 700, color: ACCENT });

el('rect', { width: 1080, height: 1920, filter: 'url(#grain)' });
el('rect', { width: 1080, height: 1920, fill: 'url(#vignette)' });

await Promise.all(['700 40px Unbounded', '600 40px Inter', '700 40px Inter'].map((f) => document.fonts.load(f, 'Ay·?')));
await document.fonts.ready;
window.__ready = true;
