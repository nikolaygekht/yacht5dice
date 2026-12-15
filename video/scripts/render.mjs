/* global process, console, window */
// Renders the film: every frame captured from film/index.html in headless Chrome, piped into ffmpeg
// with the mixed sound (out/mix.wav) → out/film.mp4.
//   node scripts/render.mjs                  the whole film
//   node scripts/render.mjs --stills 1,8.5   PNG stills → out/stills/
//   node scripts/render.mjs --events         the film's sound cues → out/events.json
//   options: --from s --to s (a part), --out file.mp4, --noaudio
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { FFMPEG, open, OUT, VIDEO } from './browser.mjs';

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i < 0 ? undefined : (args[i + 1] ?? '');
};
const flag = (name) => args.includes(name);

const cues = JSON.parse(fs.readFileSync(path.join(VIDEO, 'cues.json'), 'utf8'));
fs.mkdirSync(OUT, { recursive: true });
const { page, close } = await open('video/film/index.html', { width: cues.width, height: cues.height });

try {
  if (flag('--events')) {
    const ev = await page.evaluate(() => window.filmEvents());
    fs.writeFileSync(path.join(OUT, 'events.json'), JSON.stringify(ev, null, 1));
    console.log(`out/events.json: ${ev.events.length} events, ${ev.draws.length} lines drawn`);
  } else if (flag('--stills')) {
    const times = (opt('--stills') || '0.5,2.6,4.8,7.2,9.6,12,17.4,22').split(',').map(Number);
    const dir = path.join(OUT, 'stills');
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    for (const t of times) {
      await page.evaluate((x) => window.renderAt(x), t);
      const file = path.join(dir, `t${t.toFixed(2).padStart(5, '0')}.png`);
      await page.screenshot({ path: file, type: 'png' });
      console.log(path.relative(VIDEO, file));
    }
  } else {
    const fps = cues.fps;
    const from = Number(opt('--from') ?? 0);
    const to = Number(opt('--to') ?? cues.duration);
    const frames = Math.round((to - from) * fps);
    const out = path.resolve(VIDEO, opt('--out') ?? 'out/film.mp4');
    const wav = path.join(OUT, 'mix.wav');
    const audio = !flag('--noaudio') && fs.existsSync(wav);
    if (!flag('--noaudio') && !audio) throw new Error('out/mix.wav missing: run npm run score && npm run mix, or pass --noaudio');
    const ff = spawn(FFMPEG, [
      '-y', '-loglevel', 'error',
      '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
      ...(audio ? ['-ss', String(from), '-t', String(to - from), '-i', wav] : []),
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(fps),
      ...(audio ? ['-c:a', 'aac', '-b:a', '192k', '-ar', '48000'] : []),
      '-movflags', '+faststart', '-t', String(to - from), out,
    ], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((resolve, reject) => ff.on('close', (c) => (c === 0 ? resolve() : reject(new Error(`ffmpeg exited ${c}`)))));
    const started = Date.now();
    for (let f = 0; f < frames; f++) {
      const t = from + (f + 0.5) / fps; // the frame's middle
      await page.evaluate((x) => window.renderAt(x), t);
      const png = await page.screenshot({ type: 'png' });
      if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
      if (f % 60 === 0) process.stdout.write(`\rframe ${f}/${frames}`);
    }
    ff.stdin.end();
    await done;
    console.log(`\r${path.relative(VIDEO, out)}: ${frames} frames in ${((Date.now() - started) / 1000).toFixed(0)} s`);
  }
} finally {
  await close();
}
