/* global process, console */
// A contact sheet of the stills in out/stills → out/sheet.png, to look at them together.
// Usage: node scripts/sheet.mjs [columns]
import fs from 'node:fs';
import path from 'node:path';
import { open, OUT } from './browser.mjs';

const cols = Number(process.argv[2] ?? 5);
const dir = path.join(OUT, 'stills');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort();
const w = 300;
const h = Math.round((w * 1920) / 1080);
const rows = Math.ceil(files.length / cols);
const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#888;font:600 16px sans-serif}
div{display:grid;grid-template-columns:repeat(${cols},${w}px);gap:8px;padding:8px}
figure{margin:0;color:#fff}img{width:${w}px;height:${h}px;display:block}</style><div>
${files.map((f) => `<figure><img src="stills/${f}"><figcaption>${f}</figcaption></figure>`).join('')}</div>
<script>Promise.all([...document.images].map(i=>i.decode())).then(()=>window.__ready=true)</script>`;
fs.writeFileSync(path.join(OUT, 'sheet.html'), html);
const { page, close } = await open('video/out/sheet.html', { width: cols * (w + 8) + 8, height: rows * (h + 30) + 8 });
await page.screenshot({ path: path.join(OUT, 'sheet.png'), fullPage: true });
await close();
console.log('out/sheet.png');
