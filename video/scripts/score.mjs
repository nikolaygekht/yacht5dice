/* global console, Buffer */
// The film's music and sound, synthesised from cues.json and out/events.json (npm run events) into
// out/score.wav — 48 kHz stereo. Deterministic: seeded noise, no samples, nothing downloaded.
// A soft plucked arpeggio over a pad, C major, a chord per beat; dice clack as they land; a bell
// as the colour fills; the pen whispers while it draws; the music ducks under the voice.
import fs from 'node:fs';
import path from 'node:path';
import { OUT, VIDEO } from './browser.mjs';

const cues = JSON.parse(fs.readFileSync(path.join(VIDEO, 'cues.json'), 'utf8'));
const { events, draws } = JSON.parse(fs.readFileSync(path.join(OUT, 'events.json'), 'utf8'));
const B = cues.beats;
const SR = 48000;
const N = Math.ceil(cues.duration * SR);
const music = [new Float32Array(N), new Float32Array(N)];
const fx = [new Float32Array(N), new Float32Array(N)];

let seed = 12345;
const rand = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const noise = () => rand() * 2 - 1;
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** Adds `fn(i)` (a mono sample, i from the start) at time t, panned −1…1. */
function add(bus, t, len, pan, fn) {
  const s = Math.round(t * SR);
  const l = Math.cos(((pan + 1) * Math.PI) / 4);
  const r = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < len && s + i < N; i++) {
    if (s + i < 0) continue;
    const v = fn(i);
    bus[0][s + i] += v * l;
    bus[1][s + i] += v * r;
  }
}

// ---------------------------------------------------------------- instruments
/** A plucked string (Karplus–Strong), soft and short. */
function pluck(bus, t, midi, vel, pan, dur = 1.6) {
  const p = Math.round(SR / hz(midi));
  const buf = new Float32Array(p).map(() => noise());
  for (let k = 0; k < 3; k++) for (let i = 0; i < p; i++) buf[i] = 0.5 * (buf[i] + buf[(i + 1) % p]); // a warmer attack
  let idx = 0;
  add(bus, t, Math.round(dur * SR), pan, (i) => {
    const v = buf[idx];
    buf[idx] = 0.996 * 0.5 * (buf[idx] + buf[(idx + 1) % p]);
    idx = (idx + 1) % p;
    const env = Math.min(1, i / 60) * Math.exp(-i / (SR * 0.9));
    return v * vel * env;
  });
}

/** A pad: three detuned sines per note, slow in and out. */
function pad(bus, t0, t1, notes, vel) {
  const len = Math.round((t1 - t0 + 0.6) * SR);
  const att = 0.35 * SR;
  const rel = 0.6 * SR;
  const body = (t1 - t0) * SR;
  for (const m of notes) {
    for (const [d, pan] of [[-0.06, -0.5], [0, 0], [0.06, 0.5]]) {
      const w = 2 * Math.PI * hz(m + d) / SR;
      const ph = rand() * 6.28;
      add(bus, t0, len, pan, (i) => {
        const env = Math.min(1, i / att) * (i < body ? 1 : Math.max(0, 1 - (i - body) / rel));
        return (Math.sin(w * i + ph) + 0.25 * Math.sin(2 * w * i + ph)) * vel * env / notes.length;
      });
    }
  }
}

/** A bell: inharmonic partials, a long ring. */
function bell(bus, t, midi, vel, pan, ring = 1.4) {
  const f = hz(midi);
  const partials = [[1, 1], [2.0, 0.5], [2.76, 0.3], [5.4, 0.15], [8.93, 0.08]];
  add(bus, t, Math.round(ring * 2 * SR), pan, (i) => {
    let v = 0;
    for (const [r, a] of partials) v += a * Math.sin((2 * Math.PI * f * r * i) / SR) * Math.exp(-i / (SR * ring / (1 + r * 0.6)));
    return v * vel * Math.min(1, i / 30);
  });
}

/** A die landing on a wooden tray: a bandpassed click and a low knock. */
function clack(t, vel, pan) {
  let lp = 0;
  let hp = 0;
  add(fx, t, Math.round(0.09 * SR), pan, (i) => {
    const n = noise();
    lp += 0.35 * (n - lp);
    hp = n - lp;
    const click = hp * Math.exp(-i / (SR * 0.006));
    const knock = Math.sin((2 * Math.PI * 190 * i) / SR) * Math.exp(-i / (SR * 0.025));
    return (0.8 * click + 0.7 * knock) * vel;
  });
}

/** A small pop: a quick downward sine. */
function pop(t, vel, pan, f0 = 900, f1 = 480) {
  let ph = 0;
  add(fx, t, Math.round(0.07 * SR), pan, (i) => {
    const f = f1 + (f0 - f1) * Math.exp(-i / (SR * 0.012));
    ph += (2 * Math.PI * f) / SR;
    return Math.sin(ph) * Math.exp(-i / (SR * 0.018)) * vel;
  });
}

/** Air moving: noise through a band that sweeps up. */
function whoosh(t, vel, pan, dur = 0.35) {
  let a = 0;
  let b = 0;
  const len = Math.round(dur * SR);
  add(fx, t - dur * 0.5, len, pan, (i) => {
    const u = i / len;
    const k = 0.02 + 0.25 * u;
    a += k * (noise() - a);
    b += k * (a - b);
    return (a - b) * Math.sin(Math.PI * u) ** 2 * vel * 3;
  });
}

// ---------------------------------------------------------------- the music
// C major. A chord per section; the Color fill resolves home.
const C = [48, 55, 60, 64, 67];
const Am = [45, 52, 57, 60, 64];
const F = [41, 48, 53, 57, 60];
const G = [43, 50, 55, 59, 62];
const Fmaj7 = [41, 48, 52, 57, 64];
const sections = [
  [0, B.yacht, C],
  [B.yacht, B.classic, F],
  [B.classic, B.color, Am],
  [B.color, B.fill, G],
  [B.fill, B.opponents, C],
];
// the opponents: a chord per face
const faceStep = 0.92;
const faceChords = [Am, F, C, G, Am, F];
faceChords.forEach((ch, i) => sections.push([B.opponents + i * faceStep, B.opponents + (i + 1) * faceStep, ch]));
sections.push([B.opponents + 6 * faceStep, B.magister, G]);
sections.push([B.magister, B.end, Fmaj7]);
sections.push([B.end, cues.duration, C]);
sections.sort((a, b) => a[0] - b[0]);

const beat = 60 / 104 / 2; // an eighth at 104 bpm
for (const [t0, t1, ch] of sections) {
  pad(music, t0, t1, [ch[0] - 12, ...ch.slice(1, 4)], 0.045);
  const arp = [ch[2], ch[3], ch[4], ch[3] + 12, ch[4], ch[3]];
  let k = 0;
  for (let t = Math.ceil(t0 / beat) * beat; t < t1 && t < B.end + 1.2; t += beat, k++) {
    pluck(music, t, arp[k % arp.length] + 12, 0.16, (k % 2 ? 0.35 : -0.35));
  }
  pluck(music, t0, ch[0], 0.22, 0, 2.4);
}
// the end: a last chord, rung out
for (const [m, p] of [[48, 0], [64, -0.3], [67, 0.3], [72, 0], [76, 0.2]]) pluck(music, B.end + 2.6, m + 12, 0.2, p, 3);
bell(music, B.end + 2.6, 84, 0.08, 0, 2.2);

// ---------------------------------------------------------------- the sound effects
let lands = 0;
for (const e of events) {
  const pan = Math.sin(e.t * 7.3) * 0.5;
  switch (e.k) {
    case 'land': clack(e.t, 0.5, ((lands++ % 5) - 2) * 0.25); break;
    case 'pop': pop(e.t, 0.18, pan); break;
    case 'tick': pop(e.t, 0.12, pan, 2400, 1600); break;
    case 'fill': bell(fx, e.t, 79 + (Math.round(e.t * 10) % 3) * 4, 0.08, pan, 0.8); break;
    case 'chime': for (const [m, p] of [[72, -0.3], [76, 0], [79, 0.3], [84, 0]]) bell(fx, e.t, m, 0.07, p, 1.6); break;
    case 'yacht': for (const [m, p] of [[79, -0.2], [84, 0.2], [88, 0]]) bell(fx, e.t, m, 0.09, p, 1.2); whoosh(e.t, 0.25, 0, 0.5); break;
    case 'face': pop(e.t, 0.16, 0, 700, 420); break;
    case 'whoosh': whoosh(e.t + 0.15, 0.22, (e.t * 3) % 2 - 1); break;
  }
}
// the pen: a whisper while any line draws
{
  const on = new Uint8Array(N);
  for (const [a, b] of draws) for (let i = Math.max(0, Math.round(a * SR)); i < Math.min(N, b * SR); i++) on[i] = 1;
  let env = 0;
  let lp = 0;
  let lp2 = 0;
  for (let i = 0; i < N; i++) {
    env += (on[i] - env) * (on[i] ? 0.002 : 0.0006);
    const n = noise();
    lp += 0.5 * (n - lp);
    lp2 += 0.08 * (n - lp2);
    const v = (lp - lp2) * env * 0.05 * (0.7 + 0.3 * Math.sin(i / 900));
    fx[0][i] += v;
    fx[1][i] += v;
  }
}

// ---------------------------------------------------------------- duck the music under the voice
const duck = new Float32Array(N).fill(1);
for (const v of cues.vo) {
  const a = (v.at + v.speech[0] - 0.1) * SR;
  const b = (v.at + v.speech[1] + 0.15) * SR;
  for (let i = Math.max(0, Math.floor(a)); i < Math.min(N, b); i++) duck[i] = 0.5;
}
let g = 1;
for (let i = 0; i < N; i++) {
  g += (duck[i] - g) * 0.0008; // ~25 ms
  duck[i] = g;
}

// ---------------------------------------------------------------- write
const fadeOut = Math.round(0.4 * SR);
const pcm = Buffer.alloc(N * 4);
let peak = 0;
for (let i = 0; i < N; i++) {
  const f = i > N - fadeOut ? (N - i) / fadeOut : 1;
  for (let c = 0; c < 2; c++) {
    const v = Math.tanh((music[c][i] * duck[i] + fx[c][i]) * 0.9) * f;
    peak = Math.max(peak, Math.abs(v));
    pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), (i * 2 + c) * 2);
  }
}
const head = Buffer.alloc(44);
head.write('RIFF', 0);
head.writeUInt32LE(36 + pcm.length, 4);
head.write('WAVEfmt ', 8);
head.writeUInt32LE(16, 16);
head.writeUInt16LE(1, 20);
head.writeUInt16LE(2, 22);
head.writeUInt32LE(SR, 24);
head.writeUInt32LE(SR * 4, 28);
head.writeUInt16LE(4, 32);
head.writeUInt16LE(16, 34);
head.write('data', 36);
head.writeUInt32LE(pcm.length, 40);
fs.writeFileSync(path.join(OUT, 'score.wav'), Buffer.concat([head, pcm]));
console.log(`out/score.wav: ${cues.duration} s, peak ${(20 * Math.log10(peak)).toFixed(1)} dBFS`);
