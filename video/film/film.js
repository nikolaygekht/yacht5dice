/* global document, window, fetch */
// The promo film: draws the frame for any time t — window.renderAt(t). No clock and no
// Math.random: every frame is a pure function of t, so a render is the same every time.
// Line art on paper: one ink line, an orange pen tip leading it; colour enters with Color mode.
import { FACES } from './faces.js';

const cues = await (await fetch('../cues.json')).json();
const B = cues.beats;

const INK = '#1F2A44';
const PAPER = '#F4EFE6';
const CARD = '#FFFDF8';
const ACCENT = '#E0662B';
const MUTED = '#5A6175';
const RED = '#C8392F';
const GREEN = '#2E7D4F';
const BLUE = '#2C5BB8';
const LINE = 6; // the line's width in pixels

const NS = 'http://www.w3.org/2000/svg';
const root = document.getElementById('film');

// ---------------------------------------------------------------- maths
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const span = (t, at, dur) => clamp((t - at) / dur);
const inOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2); // ≈ cubic-bezier(.65,0,.35,1)
const out3 = (u) => 1 - (1 - u) ** 3;
const outBack = (u) => {
  const c = 1.9;
  return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2;
};
const inBack = (u) => 2.7 * u * u * u - 1.7 * u * u;
function hash(n) {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
function mixColor(a, b, u) {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], u))).join(',')})`;
}

// ---------------------------------------------------------------- the scene graph
function el(tag, attrs = {}, parent = root) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined) e.setAttribute(k, v);
  parent.appendChild(e);
  return e;
}
const items = []; // { update(t) } in drawing order
const pens = []; // the lines being drawn this frame: the pen tip follows the newest
const EVENTS = []; // for the sound: { t, k }
const DRAWS = []; // [from, to] of every line drawn, for the pen's whisper
const at = (fn) => items.push({ update: fn });

/**
 * A line that draws itself from `at` over `dur`, and is erased from `out` over `outDur` (its tail
 * chasing its head). `shape` is an element's tag and geometry.
 */
function line(parent, shape, o) {
  const { t: tag = 'path', ...geo } = shape;
  const e = el(tag, {
    ...geo,
    fill: o.fill ?? 'none',
    stroke: o.color ?? INK,
    'stroke-width': o.width ?? LINE,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  }, parent);
  const L = e.getTotalLength();
  const it = { e, L, at: o.at, dur: o.dur, out: o.out, outDur: o.outDur ?? 0.35, keep: o.keepFill };
  DRAWS.push([o.at, o.at + o.dur]);
  it.update = (t) => {
    const p = inOut(span(t, it.at, it.dur));
    const q = it.out == null ? 0 : inOut(span(t, it.out, it.outDur));
    const shown = p - q > 0.002;
    e.setAttribute('stroke-opacity', shown ? 1 : 0);
    if (!it.keep) e.style.visibility = shown ? 'visible' : 'hidden';
    if (p >= 1 && q <= 0) {
      e.removeAttribute('stroke-dasharray');
      e.removeAttribute('stroke-dashoffset');
    } else {
      e.setAttribute('stroke-dasharray', `${(p - q) * L} ${L + 10}`);
      e.setAttribute('stroke-dashoffset', -q * L);
    }
    if (p > 0 && p < 1 && q === 0 && o.pen !== false) pens.push({ start: it.at, e, len: p * L });
  };
  items.push(it);
  return e;
}

/** Text that rises into place, letter by letter when `stagger` is set, and leaves the same way. */
function text(parent, str, x, y, o) {
  const e = el('text', {
    x, y,
    'text-anchor': o.anchor ?? 'middle',
    'font-family': o.family ?? 'Inter',
    'font-weight': o.weight ?? 600,
    'font-size': o.size ?? 48,
    fill: o.color ?? INK,
    'letter-spacing': o.ls ?? 0,
  }, parent);
  const chars = o.stagger ? [...str] : [str];
  const spans = chars.map((c) => {
    const s = el('tspan', {}, e);
    s.textContent = c;
    return s;
  });
  const dur = o.dur ?? 0.35;
  at((t) => {
    const b = o.out == null ? 0 : inOut(span(t, o.out, o.outDur ?? 0.3));
    let any = false;
    spans.forEach((s, i) => {
      const a = out3(span(t, o.at + i * (o.stagger ?? 0), dur));
      s.setAttribute('opacity', a * (1 - b));
      any ||= a * (1 - b) > 0.001;
    });
    const a0 = out3(span(t, o.at, dur));
    e.setAttribute('transform', `translate(0 ${(1 - a0) * 22 - b * 18})`);
    e.style.visibility = any ? 'visible' : 'hidden';
  });
  return e;
}

// ---------------------------------------------------------------- paper
const defs = el('defs');
const grain = el('filter', { id: 'grain', x: 0, y: 0, width: '100%', height: '100%' }, defs);
el('feTurbulence', { type: 'fractalNoise', baseFrequency: 0.9, numOctaves: 2, seed: 7, result: 'n' }, grain);
el('feColorMatrix', { type: 'matrix', values: '0 0 0 0 0.12  0 0 0 0 0.16  0 0 0 0 0.27  0 0 0 0.09 0' }, grain);
const vignette = el('radialGradient', { id: 'vignette', cx: 0.5, cy: 0.45, r: 0.75 }, defs);
el('stop', { offset: 0.6, 'stop-color': INK, 'stop-opacity': 0 }, vignette);
el('stop', { offset: 1, 'stop-color': INK, 'stop-opacity': 0.1 }, vignette);
el('rect', { width: 1080, height: 1920, fill: PAPER });
const stage = el('g'); // everything that moves
el('rect', { width: 1080, height: 1920, filter: 'url(#grain)', 'pointer-events': 'none' });
el('rect', { width: 1080, height: 1920, fill: 'url(#vignette)' });
const penLayer = el('g');
const captionLayer = el('g');

// ---------------------------------------------------------------- dice
const PIP = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const SLOTS = [[-1, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [1, 1]];

function roundedSquare(s, r) {
  const h = s / 2;
  return `M 0 ${-h} H ${h - r} A ${r} ${r} 0 0 1 ${h} ${-h + r} V ${h - r} A ${r} ${r} 0 0 1 ${h - r} ${h}`
    + ` H ${-h + r} A ${r} ${r} 0 0 1 ${-h} ${h - r} V ${-h + r} A ${r} ${r} 0 0 1 ${-h + r} ${-h} Z`;
}

let clipIds = 0;
/**
 * A die: its outline drawn as a line, pips that pop in, a colour that floods it from the centre.
 * `state(t)` gives { x, y, rot, sx, sy, scale, face, color, flood, pips, visible }.
 */
function die(parent, size, draw, state) {
  const g = el('g', {}, parent);
  const cid = `dc${clipIds++}`;
  const clip = el('clipPath', { id: cid }, defs);
  const floodCircle = el('circle', { cx: 0, cy: 0, r: 0 }, clip);
  const d = roundedSquare(size, size * 0.19);
  const body = el('path', { d, fill: CARD, 'fill-opacity': 0 }, g);
  const flood = el('path', { d, 'clip-path': `url(#${cid})` }, g);
  line(g, { d }, { at: draw.at, dur: draw.dur, out: draw.out, outDur: draw.outDur, keepFill: true });
  const o = size * 0.26;
  const pips = SLOTS.map(([px, py]) => el('circle', { cx: px * o, cy: py * o, r: size * 0.085 }, g));
  at((t) => {
    const s = state(t);
    g.style.display = s.visible === false ? 'none' : ''; // display: a child's own visibility would show through
    if (s.visible === false) return;
    g.setAttribute('transform',
      `translate(${s.x} ${s.y}) rotate(${s.rot ?? 0}) scale(${(s.scale ?? 1) * (s.sx ?? 1)} ${(s.scale ?? 1) * (s.sy ?? 1)})`);
    body.setAttribute('fill-opacity', s.card ?? 0);
    floodCircle.setAttribute('r', (s.flood ?? 0) * size * 0.75);
    flood.setAttribute('fill', s.color ?? BLUE);
    const on = PIP[s.face] ?? [];
    const white = (s.flood ?? 0) > 0.45;
    pips.forEach((p, i) => {
      const lit = on.some(([a, b]) => a === SLOTS[i][0] && b === SLOTS[i][1]);
      p.style.visibility = lit && (s.pips ?? 1) > 0 ? 'visible' : 'hidden';
      p.setAttribute('fill', white ? CARD : INK);
      p.setAttribute('transform', `scale(${s.pips ?? 1})`);
      p.setAttribute('transform-origin', `${p.getAttribute('cx')} ${p.getAttribute('cy')}`);
    });
  });
}

/** A die rolled at `start`, landing at `land`: hop, wobble, two small bounces, a squash (UI.md §4). */
function tumble(t, start, land, size, seed) {
  if (t < start) return { dy: 0, rot: 0, sx: 1, sy: 1, flying: false };
  const H = size * 0.42;
  if (t < land) {
    const u = (t - start) / (land - start);
    return { dy: -H * Math.sin(Math.PI * u), rot: 18 * Math.sin(u * 3 * Math.PI + seed) * (1 - 0.4 * u), sx: 1, sy: 1, flying: true };
  }
  const a = t - land;
  let dy = 0;
  if (a < 0.16) dy = -0.2 * H * Math.sin((Math.PI * a) / 0.16);
  else if (a < 0.26) dy = -0.07 * H * Math.sin((Math.PI * (a - 0.16)) / 0.1);
  const sq = a < 0.09 ? 0.13 * Math.sin((Math.PI * a) / 0.09) : 0;
  const rot = 18 * Math.sin(3 * Math.PI + seed) * 0.6 * (1 - clamp(a / 0.2));
  return { dy, rot, sx: 1 + sq * 0.6, sy: 1 - sq, flying: false };
}
const flick = (t, start, i, salt) => 1 + Math.floor(hash(i * 97 + Math.floor((t - start) * 9) * 13 + salt) * 6);

// ---------------------------------------------------------------- captions (the voice-over, burned in)
for (const v of cues.vo) {
  if (!v.caption) continue;
  const from = v.at + v.speech[0] - 0.08;
  const to = v.at + v.speech[1] + 0.3;
  const lines = v.caption.split('|');
  lines.forEach((ln, k) => {
    text(captionLayer, ln, 540, 1470 + (k - (lines.length - 1) / 2) * 68, {
      at: from, dur: 0.2, out: to, outDur: 0.2, size: 54, weight: 600, color: INK,
    });
  });
}

// ---------------------------------------------------------------- 1 · hook: five dice, three rolls
{
  const g = el('g', {}, stage);
  const size = 150;
  const xs = [0, 1, 2, 3, 4].map((i) => 540 + (i - 2) * 190);
  const y0 = 940;
  const first = [3, 5, 2, 6, 4];
  const roll1 = [6, 6, 3, 6, 6];
  const r1 = B.hook + 1.15;
  const r2 = B.reroll;
  const boat = el('g', {}, g); // the yacht's lines, bobbing with the dice
  const bob = (t) => {
    const u = span(t, B.yacht + 1.4, 1);
    return { rot: 1.2 * Math.sin((t - B.yacht) * 2.6) * u, dy: 6 * Math.sin((t - B.yacht) * 2.1) * u };
  };
  // the dice
  xs.forEach((x, i) => {
    const drawAt = B.hook + i * 0.16;
    const land1 = r1 + 0.45 + i * 0.06;
    const land2 = r2 + 0.45;
    EVENTS.push({ t: land1, k: 'land' });
    if (i === 2) EVENTS.push({ t: land2, k: 'land' });
    EVENTS.push({ t: drawAt + 0.42, k: 'pop' });
    die(g, size, { at: drawAt, dur: 0.42, out: B.classic - 0.1, outDur: 0.4 }, (t) => {
      let face = first[i];
      let tb = tumble(t, r1, land1, size, i * 1.7);
      if (t >= r1) face = tb.flying ? flick(t, r1, i, 1) : roll1[i];
      if (i === 2 && t >= r2) {
        tb = tumble(t, r2, land2, size, 2.2);
        face = tb.flying ? flick(t, r2, i, 2) : 6;
      }
      const pips = t < B.classic - 0.1 ? outBack(span(t, drawAt + 0.38, 0.2)) : 1 - span(t, B.classic - 0.1, 0.25);
      // the yacht: the dice shrink onto its deck
      const u = inOut(span(t, B.yacht, 0.55));
      const b = bob(t);
      const dx = lerp(x, 540 + (i - 2) * 104, u) - 540;
      const dy = lerp(y0, 1018, u) - 1100;
      const rad = (b.rot * Math.PI) / 180;
      return {
        x: 540 + dx * Math.cos(rad) - dy * Math.sin(rad),
        y: 1100 + dx * Math.sin(rad) + dy * Math.cos(rad) + b.dy + tb.dy * (1 - u),
        rot: tb.rot + b.rot, sx: tb.sx, sy: tb.sy, scale: lerp(1, 0.55, u), face,
        card: out3(span(t, drawAt + 0.25, 0.2)) * (1 - span(t, B.classic - 0.1, 0.3)), pips,
        visible: t >= drawAt && t < B.classic + 0.35,
      };
    });
  });
  // held: a short line under each held six
  [0, 1, 3, 4].forEach((i, k) => {
    line(g, { d: `M ${xs[i] - 50} ${y0 + 110} H ${xs[i] + 50}` },
      { at: r1 + 0.75 + k * 0.05, dur: 0.18, out: B.yacht, outDur: 0.25, color: ACCENT, width: 7 });
  });
  // the Yacht lands: marks burst out round the row
  const burst = B.reroll + 0.47;
  EVENTS.push({ t: burst, k: 'yacht' });
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 + 0.3;
    const rx = 520;
    const ry = 150;
    const x1 = 540 + Math.cos(a) * rx;
    const y1 = y0 + Math.sin(a) * ry;
    const x2 = 540 + Math.cos(a) * (rx + 50);
    const y2 = y0 + Math.sin(a) * (ry + 40);
    line(g, { d: `M ${x1} ${y1} L ${x2} ${y2}` }, { at: burst, dur: 0.14, out: burst + 0.2, outDur: 0.2, pen: false, width: 7 });
  }
  // the yacht: deck, hull, mast, sails, water
  const Y = B.yacht;
  const out = B.classic - 0.1;
  const hull = 'M 200 1064 L 880 1064 C 862 1112 820 1148 760 1152 L 330 1152 C 268 1148 222 1114 200 1064 Z';
  const lines = [
    [{ d: hull }, Y + 0.3, 0.55],
    [{ d: 'M 540 978 L 540 452' }, Y + 0.7, 0.3],
    [{ d: 'M 556 476 L 556 946 L 826 946 Z' }, Y + 0.9, 0.45],
    [{ d: 'M 524 512 L 524 946 L 290 946 Z' }, Y + 1.05, 0.4],
    [{ d: 'M 540 452 L 600 470 L 540 488' }, Y + 1.35, 0.2],
  ];
  const boatG = el('g', {}, boat);
  g.insertBefore(boat, g.firstChild);
  for (const [shape, a, dur] of lines) line(boatG, shape, { at: a, dur, out, outDur: 0.4 });
  let wave = 'M 60 1206';
  for (let x = 60; x < 1020; x += 80) wave += ` q 20 -22 40 0 q 20 22 40 0`;
  line(boatG, { d: wave }, { at: Y + 1.3, dur: 0.6, out, outDur: 0.4 });
  at((t) => {
    const b = bob(t);
    boatG.setAttribute('transform', `translate(0 ${b.dy}) rotate(${b.rot} 540 1100)`);
  });
  text(g, 'YACHT', 540, 330, { at: Y + 0.25, out, family: 'Unbounded', weight: 700, size: 112, stagger: 0.05, ls: 6 });
  text(g, 'five of a kind · 50 points', 540, 410, { at: Y + 0.55, out, size: 44, weight: 600, color: MUTED });
}

// ---------------------------------------------------------------- 2 · Classic: the scorecard
{
  const g = el('g', {}, stage);
  const C = B.classic;
  const out = B.color - 0.12;
  text(g, 'CLASSIC', 540, 330, { at: C + 0.1, out, family: 'Unbounded', weight: 700, size: 104, stagger: 0.04, ls: 6 });
  text(g, '13 boxes', 540, 410, { at: C + 0.4, out, size: 44, color: MUTED });
  const left = 200;
  const right = 880;
  const top = 480;
  const rowH = 58;
  const rows = [
    ['Aces', 3], ['Twos', 6], ['Threes', 9], ['Fours', 12], ['Fives', 15], ['Sixes', 24],
    ['Three of a Kind', 22], ['Four of a Kind', 26], ['Full House', 25], ['Small Straight', 30],
    ['Large Straight', 40], ['Yacht', 50], ['Chance', 23],
  ];
  const yOf = (k) => top + 20 + k * rowH + (k >= 6 ? 24 : 0);
  const bottom = yOf(13) + 14;
  const cardBg = el('rect', { x: left, y: top, width: right - left, height: bottom - top, rx: 28, fill: CARD, opacity: 0 }, g);
  line(g, { d: `M 540 ${top} H ${right - 28} A 28 28 0 0 1 ${right} ${top + 28} V ${bottom - 28} A 28 28 0 0 1 ${right - 28} ${bottom} H ${left + 28} A 28 28 0 0 1 ${left} ${bottom - 28} V ${top + 28} A 28 28 0 0 1 ${left + 28} ${top} Z` },
    { at: C + 0.05, dur: 0.65, out, outDur: 0.45 });
  line(g, { d: `M 730 ${top + 14} V ${bottom - 14}` }, { at: C + 0.55, dur: 0.3, out, outDur: 0.3, width: 4 });
  rows.forEach(([name, score], k) => {
    const y = yOf(k);
    if (k > 0 && k !== 6) {
      line(g, { d: `M ${left + 24} ${y} H ${right - 24}` }, { at: C + 0.45 + k * 0.03, dur: 0.22, out, outDur: 0.3, width: 2.5, pen: false });
    }
    if (k === 6) line(g, { d: `M ${left} ${y - 12} H ${right}` }, { at: C + 0.6, dur: 0.25, out, outDur: 0.3, width: 5 });
    text(g, name, left + 34, y + rowH / 2 + 12, { at: C + 0.5 + k * 0.035, out, anchor: 'start', size: 38, weight: 400 });
    const st = C + 0.95 + k * 0.075;
    text(g, String(score), right - 76, y + rowH / 2 + 13, { at: st, dur: 0.18, out, size: 40, weight: 700, color: k === 11 ? ACCENT : INK });
    EVENTS.push({ t: st, k: 'tick' });
  });
  // the pen rings the Yacht's 50
  const yy = yOf(11) + rowH / 2;
  line(g, { d: `M ${right - 30} ${yy - 4} C ${right - 30} ${yy - 38} ${right - 130} ${yy - 36} ${right - 128} ${yy} C ${right - 126} ${yy + 34} ${right - 30} ${yy + 34} ${right - 26} ${yy - 10}` },
    { at: C + 1.95, dur: 0.35, out, outDur: 0.3, color: ACCENT, width: 6 });
  at((t) => {
    const a = out3(span(t, C + 0.3, 0.4)) * (1 - span(t, out, 0.3));
    cardBg.setAttribute('opacity', a);
  });
}

// ---------------------------------------------------------------- 3 · Color: the line fills
{
  const g = el('g', {}, stage);
  const K = B.color;
  const F = B.fill;
  const out = B.opponents - 0.05;
  const size = 150;
  const xs = [0, 1, 2, 3, 4].map((i) => 540 + (i - 2) * 190);
  const y0 = 940;
  const colors = [RED, GREEN, BLUE, GREEN, RED];
  const faces = [2, 5, 1, 4, 6];
  const flushFaces = [3, 6, 2, 5, 4];
  const landF = (i) => B.flush + 0.45 + i * 0.06;
  // the title: COLOR in ink, its letters coloured with the fill
  const title = text(g, 'COLOR', 540, 330, { at: K + 0.1, out, family: 'Unbounded', weight: 700, size: 112, stagger: 0.05, ls: 6 });
  const letters = [...title.children];
  at((t) => letters.forEach((s, i) => s.setAttribute('fill', mixColor(INK, [RED, GREEN, BLUE, GREEN, RED][i], span(t, F + i * 0.06, 0.25)))));
  text(g, '17 boxes · three colors', 540, 410, { at: K + 0.4, out, size: 44, color: MUTED });
  xs.forEach((x, i) => {
    const drawAt = K + 0.1 + i * 0.09;
    const fillAt = F + i * 0.07;
    const land = landF(i);
    EVENTS.push({ t: fillAt, k: 'fill' });
    EVENTS.push({ t: land, k: 'land' });
    die(g, size, { at: drawAt, dur: 0.35 }, (t) => {
      const tb = tumble(t, B.flush, land, size, i * 2.3);
      let face = faces[i];
      let color = colors[i];
      if (t >= B.flush) {
        face = tb.flying ? flick(t, B.flush, i, 5) : flushFaces[i];
        color = tb.flying ? [RED, GREEN, BLUE][Math.floor(hash(i * 31 + Math.floor((t - B.flush) * 9)) * 3)] : BLUE;
      }
      const gone = inBack(span(t, out + i * 0.03, 0.25));
      return {
        x, y: y0 + tb.dy, rot: tb.rot, sx: tb.sx, sy: tb.sy, scale: 1 - gone, face, color,
        flood: out3(span(t, fillAt, 0.3)), card: 1, pips: outBack(span(t, drawAt + 0.3, 0.2)), visible: t >= drawAt && gone < 1,
      };
    });
    // the colour's ring and its symbol under the die
    const ring = el('circle', { cx: x, cy: y0, fill: 'none', 'stroke-width': 6 }, g);
    const sym = el('g', {}, g);
    const shapes = {
      [RED]: el('circle', { cx: 0, cy: 0, r: 17 }, sym),
      [GREEN]: el('path', { d: 'M 0 -19 L 19 15 L -19 15 Z' }, sym),
      [BLUE]: el('rect', { x: -16, y: -16, width: 32, height: 32 }, sym),
    };
    at((t) => {
      const u = span(t, fillAt, 0.55);
      ring.setAttribute('r', lerp(80, 128, out3(u)));
      ring.setAttribute('stroke', colors[i]);
      ring.setAttribute('opacity', u > 0 && u < 1 ? 0.8 * (1 - u) : 0);
      const c = t >= land ? BLUE : colors[i];
      const a = outBack(span(t, fillAt, 0.25)) * (1 - inBack(span(t, out + i * 0.03, 0.25)));
      sym.setAttribute('transform', `translate(${x} ${y0 + 138}) scale(${Math.max(0, a)})`);
      for (const [k, e] of Object.entries(shapes)) {
        e.setAttribute('fill', k);
        e.style.visibility = k === c ? 'visible' : 'hidden';
      }
    });
  });
  text(g, 'Flush · 35', 540, 1190, { at: landF(4) + 0.05, dur: 0.25, out, family: 'Unbounded', weight: 700, size: 58, color: BLUE });
  EVENTS.push({ t: F, k: 'chime' });
}

// ---------------------------------------------------------------- 4 · the opponents
const SLOT_Y = 330;
const slotX = (i) => 120 + i * 140;
const SLOT_R = 58;
{
  const g = el('g', {}, stage);
  cues.opponents.forEach((_, i) => {
    line(g, { t: 'circle', cx: slotX(i), cy: SLOT_Y, r: SLOT_R }, { at: B.opponents + i * 0.05, dur: 0.35, width: 3, color: MUTED, pen: false });
  });
  text(g, '?', slotX(6), SLOT_Y + 20, { at: B.opponents + 0.4, out: B.end - 0.35, family: 'Unbounded', weight: 700, size: 54, color: MUTED });
}

/** One opponent: the portrait drawn line by line, then filled; then it flies to its slot. */
function opponent(index, start, { drawSpan, fillAt, flyAt, flyDur }) {
  const o = cues.opponents[index];
  const outer = el('g', {}, stage);
  const cid = `face${index}`;
  const clip = el('clipPath', { id: cid }, defs);
  el('circle', { cx: 60, cy: 60, r: 60 }, clip);
  const inner = el('g', { 'clip-path': `url(#${cid})` }, outer);
  const parts = FACES[o.id];
  const inkLines = parts.filter((p) => p.stroke === INK);
  const badge = el('circle', { cx: 60, cy: 60, r: 59.5, fill: PAPER }, inner);
  const strokes = []; // [element, its own width]
  const fills = []; // [element, its colour, opacity]
  const dots = []; // [element, when]
  const paints = []; // [element, opacity]
  let k = 0;
  for (const p of parts) {
    const { t: tag, fill, stroke, sw, op, fop, cap, dash, ...geo } = p;
    if (stroke === INK) {
      const when = start + (drawSpan * k++) / inkLines.length;
      const e = line(inner, { t: tag, ...geo }, { at: when, dur: 0.26, fill: fill ? PAPER : 'none', keepFill: true, width: sw });
      if (dash) e.dataset.dash = dash;
      strokes.push([e, sw]);
      if (fill) fills.push([e, fill, fop ?? 1]);
      if (op) e.setAttribute('opacity', op);
    } else if (fill === INK && fop === undefined && !stroke) {
      const e = el(tag, { ...geo, fill: INK }, inner);
      dots.push([e, start + (drawSpan * k) / inkLines.length]);
    } else {
      const e = el(tag, { ...geo, fill: fill ?? 'none', stroke: stroke ?? 'none', 'stroke-width': sw ?? 0, 'stroke-linecap': cap ?? 'butt' }, inner);
      if (dash) e.setAttribute('stroke-dasharray', dash);
      paints.push([e, (op ?? 1) * (fop ?? 1)]);
      if (fop !== undefined) e.setAttribute('fill-opacity', 1);
    }
  }
  const ring = line(outer, { t: 'circle', cx: 60, cy: 60, r: 59.5 }, { at: start - 0.05, dur: 0.35, width: 2, pen: false });
  strokes.push([ring, 2]);
  EVENTS.push({ t: fillAt, k: 'face' });
  EVENTS.push({ t: flyAt, k: 'whoosh' });
  const BIG = 4.5;
  const cx = 540;
  const cy = 840;
  const tx = slotX(index);
  at((t) => {
    const u = inOut(span(t, flyAt, flyDur));
    const sc = lerp(BIG, (SLOT_R * 2) / 120, u);
    const bobbing = 4 * Math.sin((t - B.end) * 2.4 + index) * span(t, B.end + 0.6, 1);
    const x = lerp(cx, tx, u);
    const y = lerp(cy, SLOT_Y, u) - 70 * Math.sin(Math.PI * u) + bobbing;
    outer.setAttribute('transform', `translate(${x - 60 * sc} ${y - 60 * sc}) scale(${sc})`);
    outer.style.display = t >= start - 0.05 ? '' : 'none';
    const px = lerp(LINE, 2.6, u);
    for (const [e, sw] of strokes) e.setAttribute('stroke-width', (sw / 2) * (px / sc));
    const f = out3(span(t, fillAt, 0.3));
    badge.setAttribute('fill', mixColor(PAPER, o.bg, f));
    for (const [e, c, a] of fills) {
      e.setAttribute('fill', mixColor(PAPER, c, f));
      e.setAttribute('fill-opacity', lerp(1, a, f));
    }
    for (const [e, a] of paints) e.setAttribute('opacity', a * f);
    for (const [e, when] of dots) {
      const s = outBack(span(t, when, 0.16));
      e.setAttribute('opacity', s > 0 ? 1 : 0);
    }
  });
  return { outer };
}

{
  const nameY = 1225;
  cues.opponents.slice(0, 6).forEach((o, i) => {
    const s = B.opponents + 0.15 + i * 0.92;
    opponent(i, s, { drawSpan: 0.36, fillAt: s + 0.5, flyAt: s + 0.66, flyDur: 0.32 });
    text(stage, o.name, 540, nameY, { at: s + 0.12, dur: 0.2, out: s + 0.66, outDur: 0.18, family: 'Unbounded', weight: 700, size: 66 });
    text(stage, o.tag, 540, nameY + 72, { at: s + 0.22, dur: 0.2, out: s + 0.66, outDur: 0.18, size: 46, color: MUTED });
  });
  const M = B.magister;
  opponent(6, M + 0.05, { drawSpan: 0.6, fillAt: M + 0.8, flyAt: B.end - 0.4, flyDur: 0.45 });
  const o = cues.opponents[6];
  text(stage, o.name, 540, nameY, { at: M + 0.25, out: B.end - 0.4, outDur: 0.2, family: 'Unbounded', weight: 700, size: 72, stagger: 0.03 });
  text(stage, o.tag, 540, nameY + 76, { at: M + 0.55, out: B.end - 0.4, outDur: 0.2, size: 48, color: MUTED });
}

// ---------------------------------------------------------------- 5 · the end card
{
  const g = el('g', {}, stage);
  const E = B.end;
  // the logo's dice (app/public/icons/icon.svg), drawn, then filled
  const logo = [
    { dx: -100, dy: -58, rot: -12, color: RED },
    { dx: 102, dy: -58, rot: 11, color: BLUE },
    { dx: 0, dy: 64, rot: -4, color: GREEN },
  ];
  const S = 1.3;
  const size = 168 * S;
  logo.forEach((d, i) => {
    const drawAt = E + 0.1 + i * 0.15;
    const fillAt = E + 0.75 + i * 0.09;
    EVENTS.push({ t: fillAt, k: 'fill' });
    // the hard shadow under it
    const shadow = el('path', { d: roundedSquare(size, size * 0.2), fill: INK }, g);
    at((t) => {
      const f = out3(span(t, fillAt, 0.25));
      shadow.setAttribute('opacity', f);
      shadow.setAttribute('transform', `translate(${540 + d.dx * S + 8 * S * f} ${790 + d.dy * S + 8 * S * f}) rotate(${d.rot + 1.2 * Math.sin((t - E) * 1.7 + i) * span(t, E + 1.6, 1)})`);
    });
    die(g, size, { at: drawAt, dur: 0.45 }, (t) => ({
      x: 540 + d.dx * S, y: 790 + d.dy * S,
      rot: d.rot + 1.2 * Math.sin((t - E) * 1.7 + i) * span(t, E + 1.6, 1),
      face: 5, color: d.color, flood: out3(span(t, fillAt, 0.3)), card: 1,
      pips: outBack(span(t, fillAt + 0.1, 0.22)), visible: t >= drawAt,
    }));
  });
  text(g, cues.end.title, 540, 1135, { at: E + 0.6, family: 'Unbounded', weight: 700, size: 70, stagger: 0.03 });
  text(g, cues.end.line, 540, 1215, { at: E + 1.25, size: 46, weight: 600, color: MUTED });
  text(g, cues.end.url, 540, 1318, { at: E + 1.9, size: 54, weight: 700, color: ACCENT });
  line(g, { d: 'M 270 1346 C 420 1360 660 1352 810 1342' }, { at: E + 2.1, dur: 0.5, color: ACCENT, width: 6 });
}

// ---------------------------------------------------------------- the pen tip
const glow = el('circle', { r: 30, fill: ACCENT, opacity: 0.18 }, penLayer);
const tip = el('circle', { r: 10, fill: ACCENT }, penLayer);
let lastPen = null;

function renderAt(t) {
  pens.length = 0;
  for (const it of items) it.update(t);
  let pen = null;
  for (const p of pens) if (!pen || p.start >= pen.start) pen = p;
  if (pen) {
    const pt = pen.e.getPointAtLength(pen.len);
    const m = pen.e.getCTM();
    lastPen = [m.a * pt.x + m.c * pt.y + m.e, m.b * pt.x + m.d * pt.y + m.f];
  }
  // the pen rests at the end of the underline on the end card
  const resting = t > B.end + 2.6;
  const show = pen || resting;
  penLayer.style.visibility = show ? 'visible' : 'hidden';
  if (resting && !pen) lastPen = [810, 1342];
  if (show && lastPen) {
    const pulse = resting ? 1 + 0.15 * Math.sin((t - B.end) * 4) : 1;
    tip.setAttribute('cx', lastPen[0]);
    tip.setAttribute('cy', lastPen[1]);
    glow.setAttribute('cx', lastPen[0]);
    glow.setAttribute('cy', lastPen[1]);
    glow.setAttribute('r', 30 * pulse);
  }
}

window.DEMO = { width: cues.width, height: cues.height, fps: cues.fps, duration: cues.duration };
window.renderAt = renderAt;
window.filmEvents = () => ({ events: EVENTS.sort((a, b) => a.t - b.t), draws: DRAWS });
await Promise.all(['700 70px Unbounded', '400 40px Inter', '600 40px Inter', '700 40px Inter'].map((f) => document.fonts.load(f, 'Ay·?')));
await document.fonts.ready;
renderAt(0);
window.__ready = true;
