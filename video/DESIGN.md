# The promo film — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../claude/DEV_APPROACH.md). Written **before** any code. The
concept was agreed with the user on 2026-12-15. Everything about the film lives in `video/` — its
design, plan and decisions here, nothing in `claude/` or the root (the user's, 2026-12-15).

## Goal

A vertical promo film for the game, 15–30 s, in the line-art style, with a woman's English
voice-over; its sources in `video/`, the MP4 never in git — rendered again by one command whenever
wanted. Verified by that command: it renders, then checks 1080×1920, 30 fps, a duration within
15–30 s, an audio stream, and that nothing the film says or shows (`cues.json`, `film/`) says "Yahtzee" or "AI".

**Capability:** none — a promo, outside the game (`BUILD-PLAN.md` §4 is untouched)  ·  **Governing
sections:** `UI.md` §3 (the characters), §4 (paper and ink, the dice's colours); `GAME-DESIGN.md` §4,
§5, §9; D-004, D-005, D-032

## Not in this step

A Russian version (a second voice-over over the same `cues.json`, later); the characters' own voices
(the user's: the narrator only); a horizontal cut; publishing the film anywhere.

## The film

Paper `#F4EFE6`, one line in ink `#1F2A44`, about 6 px, round caps, an orange pen tip `#E0662B`
leading it. The dice's colours enter with Color mode — the line-to-fill moment of the style. Unbounded for headings, Inter for the rest, from the repository's `@fontsource` files.

| Beat | Picture | Voice |
|---|---|---|
| hook | the pen draws a die, four more follow; they tumble and land on five sixes | *Five dice. Three rolls.* |
| yacht | the line under the dice runs into a hull, a mast and a sail: a yacht | *Chase the Yacht.* |
| classic | the line rules a scorecard; scores write themselves into its boxes | *Play it Classic…* |
| **color** | the dice fill red, green and blue, ● ▲ ■ in them; then a flush | *…or play it in Color.* |
| opponents | one face after another in line, name and a few words each: Timmy, Mrs. Pemberton, Lenny All-In, Iris, Old Frank, Margo | *Seven opponents. Each plays their own way.* |
| magister | the Magister, large | *Can you beat the Magister?* |
| end | the logo's dice, *Yacht Dice Game*, "Free · plays offline", robustagile.com/yacht — held | *Yacht Dice Game. Free, and it plays offline.* |

Captions burn the voice-over in (a vertical film is often watched muted). Type stays out of the top
10 % and the bottom 20 % (the platforms' own overlays). The opponents' words are from `GAME-DESIGN.md`
§9 and `UI.md` §3, nothing new about them.

The faces are the game's own portraits (`claude/sketches/Portrait.dc.html`, extracted into
`film/faces.js`): each layer drawn as an ink line over a paper fill — so a nearer layer hides what is
behind it — then, the line-to-fill moment again, every layer takes its real colour and the face its
badge's. The opponents are line, then fill, not line alone: the user sees the line become the
character they will play. Each shows for under a second, its name and few words with it, then flies
into a row of seven at the top; the Magister's slot waits with a "?".

Colour: the dice's three, the portraits', and the orange of the pen tip, the held dice's marks and
the Yacht's ringed 50 — ink and paper otherwise.

## Modules

No ECB roles: this is a film, not the game's code. One responsibility each still holds.

| File | Responsibility |
|---|---|
| `video/cues.json` | The one timing source: every beat's start, the voice clips' placement; picture and sound read it |
| `video/film/index.html`, `film.js`, `faces.js` | Draws the frame for any time `t` (`window.renderAt(t)`); no clock, no `Math.random` — a seeded generator |
| `video/scripts/render.mjs` | Serves the repository root, captures every frame in headless Chrome, encodes with ffmpeg |
| `video/scripts/score.mjs` | Synthesises the music bed and the dice's sounds from `cues.json` into a WAV, deterministic |
| `video/scripts/mix.mjs` | Lays the voice clips on their cues over the score, masters to −14 LUFS |
| `video/scripts/check.mjs` | The gate: the MP4's size, rate, duration, audio; the words that must not appear |
| `video/scripts/measure.mjs`, `sheet.mjs`, `faces.mjs` | Tools: a clip's spoken span; the stills on one sheet; the portraits out of the sketch |
| `video/audio/vo/*.mp3` | The voice-over, one clip a line, generated once in ElevenLabs — a source, committed |
| `video/out/` | Frames, WAVs, the MP4 — ignored by git |

`video/` is its own npm package (`puppeteer-core` only), not a workspace: the game's `npm run verify`
neither installs nor runs it. Chrome and ffmpeg are the installed ones (`VIDEO_CHROME`,
`VIDEO_FFMPEG` override the paths). The approach — a page that draws any `t`, captured frame by frame — follows
[mg-styles-15](https://github.com/Vincentwei1021/mg-styles-15) (MIT); the code here is our own.

## Seams

Time is the only one: `renderAt(t)` is a pure function of `t`, so any still can be rendered alone
(`--stills 1.2,8.5`) and a frame is the same on every render.

## Decisions

- **The voice clips are committed**, the rest is rendered. ElevenLabs costs credits and never says a
  line the same way twice; the clips are small. Rejected: *regenerating on render* — not
  reproducible, and paid each time.
- **The sound is synthesised in Node**, not with mg-styles-15's Python toolkit (numpy, scipy, numba,
  pedalboard and 56 MB of samples) — a soft bed and dice clicks need none of it; ffmpeg's `loudnorm`
  masters.
- **The voice:** ElevenLabs "Vivian – Engaging & Persuasive Ads" (`9Fs31Gis0bK8YHZLJRhz`), American,
  bright; one clip per line so each sits on its cue and can be redone alone.
- **The timings are frozen after the voice**, from the clips' measured lengths — the table above
  fixes the order, not the seconds.

## Open questions

None.
