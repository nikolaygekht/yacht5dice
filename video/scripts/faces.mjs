/* global process, console */
// Extracts the seven portraits from claude/sketches/Portrait.dc.html into JSON for film/faces.js.
// Usage: node scripts/faces.mjs ../claude/sketches/Portrait.dc.html
import fs from 'node:fs';
const src = fs.readFileSync(process.argv[2], 'utf8');
const ids = { isTema: 'tema', isZina: 'zina', isLekha: 'lekha', isIris: 'iris', isFedor: 'fedor', isMargo: 'margo', isMagistr: 'magistr' };
const out = {};
const blocks = src.split('<sc-if value="{{').slice(1);
for (const b of blocks) {
  const key = b.slice(0, b.indexOf('}}'));
  if (!ids[key]) continue;
  const svg = b.slice(b.indexOf('<svg'), b.indexOf('</svg>'));
  const els = [];
  for (const m of svg.matchAll(/<(path|circle|ellipse|rect)\s([^>]*?)>/g)) {
    const attrs = {};
    for (const a of m[2].matchAll(/([\w-]+)="([^"]*)"/g)) attrs[a[1]] = a[2];
    const style = {};
    for (const s of (attrs.style || '').split(';')) { const [k, v] = s.split(':').map((x) => x && x.trim()); if (k) style[k] = v; }
    delete attrs.style;
    els.push({ tag: m[1], ...attrs, ...style });
  }
  out[ids[key]] = els;
}
console.log(JSON.stringify(out));
