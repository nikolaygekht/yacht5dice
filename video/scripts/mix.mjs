/* global console */
// Lays the voice clips on their cues over the score and masters the whole to −14 LUFS integrated,
// true peak ≤ −1.5 dBTP (ffmpeg's loudnorm, two passes) → out/mix.wav, 48 kHz stereo.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { FFMPEG, OUT, VIDEO } from './browser.mjs';

const cues = JSON.parse(fs.readFileSync(path.join(VIDEO, 'cues.json'), 'utf8'));
const SCORE_LEVEL = 0.6; // the score under the voice
const TARGET = 'I=-14:TP=-1.5:LRA=11';

const inputs = ['-i', path.join(OUT, 'score.wav')];
const chains = [`[0:a]volume=${SCORE_LEVEL}[s]`];
cues.vo.forEach((v, i) => {
  inputs.push('-i', path.join(VIDEO, v.file));
  const ms = Math.round(v.at * 1000);
  chains.push(`[${i + 1}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${ms}|${ms}[v${i}]`);
});
const voices = cues.vo.map((_, i) => `[v${i}]`).join('');
const mixed = `${chains.join(';')};[s]${voices}amix=inputs=${cues.vo.length + 1}:normalize=0:duration=first,atrim=0:${cues.duration}`;

function ffmpeg(args) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-y', ...args], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(r.stderr);
  return r.stderr;
}

const pass1 = ffmpeg([...inputs, '-filter_complex', `${mixed},loudnorm=${TARGET}:print_format=json`, '-f', 'null', '-']);
const m = JSON.parse(pass1.slice(pass1.lastIndexOf('{'), pass1.lastIndexOf('}') + 1));
const measured = `measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}`;
const out = path.join(OUT, 'mix.wav');
ffmpeg([...inputs, '-filter_complex', `${mixed},loudnorm=${TARGET}:${measured}:linear=true,aresample=48000`, '-c:a', 'pcm_s16le', out]);
console.log(`out/mix.wav: in ${m.input_i} LUFS → −14; the voices at ${cues.vo.map((v) => v.at).join(', ')} s`);
