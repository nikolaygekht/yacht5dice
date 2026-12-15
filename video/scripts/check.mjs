/* global process, console */
// The gate: out/film.mp4 is 1080×1920 at 30 fps, 15–30 s long, has its sound at −14 LUFS ± 1, and
// nothing the film says or shows names the reference game or calls the opponents "AI" (CLAUDE.md).
// Exits 1 on any failure.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { FFMPEG, OUT, VIDEO } from './browser.mjs';

const file = path.join(OUT, 'film.mp4');
const fails = [];
const ok = (cond, what) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'}  ${what}`);
  if (!cond) fails.push(what);
};

if (!fs.existsSync(file)) {
  console.error('out/film.mp4 missing: npm run film');
  process.exit(1);
}
const probe = spawnSync(FFMPEG, ['-hide_banner', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }).stderr;
const video = probe.match(/Stream #0:\d.*Video: (\w+).*?, (\d+)x(\d+).*?, ([\d.]+) fps/);
const audio = probe.match(/Stream #0:\d.*Audio: (\w+).*?, (\d+) Hz, (\w+)/);
const dur = probe.match(/Duration: (\d+):(\d+):([\d.]+)/);
const summary = probe.slice(probe.lastIndexOf('Summary:'));
const lufs = Number(summary.match(/I:\s+(-?[\d.]+) LUFS/)?.[1]);
const peak = Number(summary.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1]);
const seconds = dur ? Number(dur[1]) * 3600 + Number(dur[2]) * 60 + Number(dur[3]) : NaN;

ok(video && video[1] === 'h264', `video H.264 (${video?.[1]})`);
ok(video && video[2] === '1080' && video[3] === '1920', `1080×1920 (${video?.[2]}×${video?.[3]})`);
ok(video && Number(video[4]) === 30, `30 fps (${video?.[4]})`);
ok(seconds >= 15 && seconds <= 30, `15–30 s (${seconds.toFixed(2)} s)`);
ok(audio && audio[1] === 'aac' && audio[2] === '48000' && audio[3] === 'stereo', `sound AAC 48 kHz stereo (${audio?.slice(1).join(' ')})`);
ok(Math.abs(lufs + 14) <= 1, `−14 LUFS ± 1 (${lufs})`);
ok(peak <= -1, `true peak ≤ −1 dBTP (${peak})`);

// what the film says and shows: the cues (captions, names, the end card) and the page
const words = [path.join(VIDEO, 'cues.json'), ...fs.readdirSync(path.join(VIDEO, 'film')).map((f) => path.join(VIDEO, 'film', f))];
for (const f of words) {
  const s = fs.readFileSync(f, 'utf8');
  ok(!/yahtzee/i.test(s) && !/\bAI\b/.test(s), `no forbidden word in ${path.relative(VIDEO, f)}`);
}

if (fails.length) {
  console.error(`\n${fails.length} failed`);
  process.exit(1);
}
console.log('\nall checks passed');
