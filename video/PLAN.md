# The promo film — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../claude/DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

A film has no unit, component or fault layers worth their cost: the one check that matters is the
rendered file and how it looks. The layers collapse to the gate and to looking.

| Layer | Tests | Catches what nothing else can |
|---|---|---|
| 4 Acceptance | `npm run check` in `video/`: 1080×1920, 30 fps, 15–30 s, an audio stream, −14 LUFS ± 1; no "Yahtzee", no "AI" as a word in what the film says or shows (`cues.json`, `film/`) | a broken render, a wrong format, a word the project forbids |
| Looking | key stills, then the film, shown to the user | whether it reads, whether it is good |

`git check-ignore` proves the MP4 and `video/out/` are ignored (`video/.gitignore`); `npm run lint` at
the root stays clean with `video/` in it — the files declare their globals, the root config untouched.

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | `video/` package; `out/` ignored; the renderer draws one die drawing itself for one second into an MP4 on this machine | the MP4 plays; `git check-ignore -v video/out/film.mp4`; root lint clean |
| 2 | The voice: seven clips in ElevenLabs, downloaded into `video/audio/vo/`, their lengths measured; `cues.json` frozen from them | the clips play; the beats in `cues.json` cover every clip |
| 3 | The picture: every beat drawn; 6–8 key stills shown to the user | the user's look at the stills |
| 4 | The sound: score and mix to the cues | the WAV at −14 LUFS; hits on the dice's landings |
| 5 | The whole film rendered, the gate passing; the film shown to the user | `npm run film && npm run check` in `video/` |
| 6 | `video/README.md` — how to render, what each file is | read through |

## Gate

`npm run film && npm run check` in `video/` — renders and checks the film; one pass or fail.

## Risks

- **The faces do not read** at under a second each — exposed by the stills in step 3, before any
  sound is built; the captions go first.
- **The renderer on Windows**: the Chrome path, GPU flags and ffmpeg's binary differ from the
  reference's macOS setup — exposed by step 1, before any choreography.
- **Fallback fonts** in headless Chrome — `__ready` waits for `document.fonts.ready` and the check
  of the stills.
