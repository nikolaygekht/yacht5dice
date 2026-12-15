/* global process, console, fetch, OfflineAudioContext */
// Measures voice clips: duration, and where the speech starts and ends (the first and last 10 ms
// window above −40 dBFS). Decoded by Chrome's Web Audio, so it needs no ffmpeg.
// Usage: node scripts/measure.mjs audio/vo/*.mp3   (paths relative to video/)
import path from 'node:path';
import { open, VIDEO, ROOT } from './browser.mjs';

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('usage: node scripts/measure.mjs <clip.mp3>…');
  process.exit(2);
}
const { page, close } = await open('video/film/blank.html', { width: 64, height: 64 });
for (const f of files) {
  const url = '/' + path.relative(ROOT, path.resolve(VIDEO, f)).split(path.sep).join('/');
  const m = await page.evaluate(async (u) => {
    const buf = await (await fetch(u)).arrayBuffer();
    const ctx = new OfflineAudioContext(1, 1, 48000);
    const audio = await ctx.decodeAudioData(buf);
    const data = audio.getChannelData(0);
    const win = Math.round(audio.sampleRate * 0.01);
    const level = 10 ** (-40 / 20);
    let first = -1;
    let last = -1;
    let peak = 0;
    for (let i = 0; i + win <= data.length; i += win) {
      let sum = 0;
      for (let k = i; k < i + win; k++) sum += data[k] * data[k];
      const rms = Math.sqrt(sum / win);
      peak = Math.max(peak, rms);
      if (rms > level) {
        if (first < 0) first = i;
        last = i + win;
      }
    }
    const s = (n) => Math.round((n / audio.sampleRate) * 1000) / 1000;
    return { duration: s(data.length), speechFrom: s(first), speechTo: s(last) };
  }, url);
  console.log(`${f}\t${m.duration}s\tspeech ${m.speechFrom}–${m.speechTo}s\t(${(m.speechTo - m.speechFrom).toFixed(2)}s)`);
}
await close();
