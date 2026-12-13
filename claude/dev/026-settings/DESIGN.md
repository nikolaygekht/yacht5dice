# 026-settings — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The Settings screen (D-051): the bot's pace, the hints, the key line, your data cleared after a
question, About — each acting at once and kept on the device. **Verified by** e2e in Chromium and
WebKit at both sizes: Fast set, a bot's turn takes about half Normal's time, still after a reload;
the "+N" hints off, an empty box shows no number; clearing the record empties the Opponents screen.

**Capability:** `APP-SHELL` (`BUILD-PLAN.md` §4)  ·  **Governing sections:** `UI.md` 1h, 1i, 1g /
D-028, D-049, D-051

## Not in this step

- Sound, animation, language (`POLISH`, D-032). The Rules screen.

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `app/src/settings/settings.ts` | Entity | `Settings` — pace, the two hints, the key line; the defaults; a pace's beat in ms; `parseSettings` checks storage's data whole | |
| `app/src/save/MatchStore.ts` | Boundary | A fourth key, `settings` | |
| `app/src/settings/SettingsBook.ts` | Controller | The settings in memory, a change saved behind it | as `ScoreBook` |
| `app/src/match/Pace.ts` | Boundary | `timerPace` takes the beat as a function, read at each beat | the pace changes mid-match |
| `app/src/save/scoreKeeper.ts` | Controller | `ResultBook.clear` | |
| `app/src/menu/Settings.svelte` | Boundary (view) | The screen; each clearing through `Question` | |
| `app/src/match/ScoreCard.svelte`, `ScoreHints.svelte`, `MatchScreen.svelte` | Boundary (view) | "+N" shown or not; "You can score" shown or not; the key line shown or not | a chosen box still shows its score |
| `app/src/navigation.ts` | Entity | A `settings` screen, the question asked (none, the scores, the record, the match) | |
| `app/vite.config.ts` | — | The version and the build's day defined at build time | |
| `app/src/App.svelte`, `app/src/main.ts` | Boundary / root | The settings read with the rest; the pace reading them; the clearings | |

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| storage | `Store<StoredSettings>` | in memory; `fake-indexeddb` | the screen, the round trip |
| the pace | `Pace` | `ManualPace`; `timerPace` with a function | a beat's length read each time |
| the page | the browser | Playwright | the gate |

## Decisions

- **The beat read at each wait**, so a pace changed on the Settings screen applies to the next match
  and to a kept one continued.
- **Hints off hide the numbers only**: the boxes still choose, and the button still says what it
  writes.

## Open questions

- None — the sketches' review may add some.
