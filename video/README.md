# The promo film

A vertical promo for Yacht Dice Game: 1080×1920, 30 fps, about 23 s, line art on paper, a woman's
English voice-over. Everything about it lives here: sources, design ([`DESIGN.md`](DESIGN.md)),
plan ([`PLAN.md`](PLAN.md)). **The MP4 is never committed** — `out/` is ignored; render it again
whenever wanted.

## Render

Needs Node ≥ 22, Google Chrome (set `VIDEO_CHROME` to its executable if it is not in the usual
place) and ffmpeg (on the PATH, or `VIDEO_FFMPEG` set to its executable). The fonts are read from the
repository's `node_modules/@fontsource`, so run `npm ci` at the root first.

```bash
cd video
npm ci
npm run film      # events → score → mix → frames: out/film.mp4 (about six minutes)
npm run check     # the gate: format, length, loudness, words
npm run thumbnail # the cover still → out/thumbnail.png and .jpg
```

While working on the picture:

```bash
npm run stills -- 0.5,4.9,9.5    # PNG stills at those seconds → out/stills/
npm run sheet                    # all the stills on one sheet → out/sheet.png
node scripts/render.mjs --noaudio --from 8 --to 11 --out out/part.mp4   # a part, silent
```

## Files

| File | What it is |
|---|---|
| `cues.json` | The one timing source: beats, where each voice clip starts and what the caption says, the opponents' names and tags, the end card |
| `film/index.html`, `film/film.js` | The film as a page: `window.renderAt(t)` draws any moment, a pure function of `t` |
| `film/thumbnail.html`, `film/thumbnail.js` | The cover: the question, the Magister and his dice, the other six, the address |
| `film/faces.js` | The seven portraits, from `claude/sketches/Portrait.dc.html` (`scripts/faces.mjs` extracts them) |
| `audio/vo/*.mp3` | The voice-over, a clip per line — **a source, committed** (below) |
| `scripts/render.mjs` | Frames from headless Chrome into ffmpeg; also `--stills` and `--events` |
| `scripts/score.mjs` | Music and sound synthesised from the cues and the film's events → `out/score.wav` |
| `scripts/mix.mjs` | Voice over score, mastered to −14 LUFS → `out/mix.wav` |
| `scripts/check.mjs` | The gate |
| `scripts/measure.mjs` | A clip's length and spoken span, for `cues.json` |
| `scripts/sheet.mjs` | The contact sheet of the stills |

## The voice

ElevenLabs, model `eleven_v4`, voice "Vivian – Engaging & Persuasive Ads" (`9Fs31Gis0bK8YHZLJRhz`),
one clip per line, generated once on 2026-12-15. The clips are committed: a new generation costs
credits and never says a line the same way twice. To redo a line, generate it with the same voice
and model, put it in `audio/vo/` under the same name, run `node scripts/measure.mjs audio/vo/<clip>`
and copy its spoken span into `cues.json`.

| Clip | Line |
|---|---|
| `1-five-dice` | [excited] Five dice. Three rolls. |
| `2-chase` | [excited] Chase the Yacht! |
| `3-classic` | Play it Classic… |
| `4-color` | [mischievously] …or play it in Color. |
| `5-opponents` | Seven opponents. Each plays their own way. |
| `6-magister` | [curious] Can you beat the Magister? |
| `7-end` | [warmly] Yacht Dice Game. Free, and it plays offline. |

## Credits

The approach — a page that draws any time `t`, captured frame by frame and joined with ffmpeg —
follows [mg-styles-15](https://github.com/Vincentwei1021/mg-styles-15) (MIT); the code here is our
own. The music and sound are synthesised, no samples. Fonts: Unbounded and Inter (SIL OFL), from
`@fontsource`.
