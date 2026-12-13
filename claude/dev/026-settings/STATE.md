# 026-settings — state

Live during phase 6 only. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and
decisions to [`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** —

## Done so far

- [x] step 1 — D-051; Phone 1h (`SettingsScreen.dc.html`), 1i (`SettingsAsk.dc.html`), Full screen 1g
  (`DeskSettings.dc.html`); Settings enabled in the six menu boards; `UI.md`; republished
  (`1797194529-d36e`). Reviewed by the user: as drawn
- [x] step 2 — `settings/settings.ts` (`Settings`, `DEFAULT_SETTINGS`, `beatMs`, `parseSettings`) —
  written with its tests, not red first
- [x] step 3 — the store's `settings` key; `settings/SettingsBook.ts`; `timerPace` takes the beat as a
  function, read at each wait; `ResultBook.clear`. `settingsBook.test.ts`, `Pace.test.ts`
- [x] step 4 — `menu/Settings.svelte` (the pace as radios, the switches as checkboxes with
  `role="switch"`, each clearing through `Question`, disabled with nothing to clear, About from the
  version and day the build defines); the card's "+N", "You can score" and the key line by the
  settings; navigation (`settings`, `askSettings`, `answerSettings`); Settings in the menu; `main.ts`
  reads four stores at once and the pace from the book. `Settings.test.ts`; the menu tests where
  Settings is enabled
- [x] step 5 — `settings.spec.ts`: the same bot turn under Fast well under Normal's time, Fast still set
  after a reload; "+N" off. The test waits for IndexedDB to hold a change before it navigates
- [x] step 6 — `npm run verify` green (unit 745, integration 304, e2e 122 + 34 skipped by design) once
  `pwa.spec.ts` waits for the menu's fonts before its reloads (the user's word): with four stores
  read before the first screen, its reload cancelled the fonts in nearly every full run; repeated 3 ×
  4 projects at 6 workers twice, 24 of 24. On https://home.gekht.us/e/yacht/

## Measurements

Coverage on the files changed: `settings.ts`, `SettingsBook.ts`, `Pace.ts` 100%; `Settings.svelte`
100% lines, 60% branches (the question's three wordings — only the record's and the saved match's
tested by name, the high scores' by its effect); `ScoreCard.svelte` 100% lines; `scoreKeeper.ts` 100%
lines. Mutation: `settings.ts` joins the next periodic run (D-018).

## Notes for the next session

## Deviations from the plan

- **`pwa.spec.ts` changed** (021's test, the user's word): it waits for the menu and its fonts
  before each reload.

## Blockers
