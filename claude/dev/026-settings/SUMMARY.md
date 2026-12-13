# 026-settings — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`: unit 745, integration 304, e2e 122 + 34
skipped by design; `settings.spec.ts` in Chromium and WebKit at both sizes)  ·  **Commits:** one
named `026-settings`
**Capability advanced:** `APP-SHELL` — Settings (D-051). On https://home.gekht.us/e/yacht/; committed at
the user's word before their play by hand.

## What shipped

- **The settings** (`settings/settings.ts`): the bot's pace — Slow 1.1 s, Normal 0.7 s, Fast 0.35 s a
  beat; "+N" on the card; "You can score"; the key line. Kept under the store's `settings` key;
  `SettingsBook` changes them at once and saves behind. `timerPace` reads its beat at each wait, so
  a new pace applies from the bot's next step.
- **The screen** (`menu/Settings.svelte`, UI.md 1h, 1i, 1g): the pace, three switches, your data —
  clear the high scores, clear your record against each (`ResultBook.clear`), forget the saved match,
  each through the one `Question` and disabled with nothing to clear — and About: the version and the
  day the build was made (defined in `vite.config.ts`), the fonts and their licence.
- **The match as set**: `ScoreCard` hides an open box's number with the hints off (a chosen box still
  shows it); `MatchScreen` drops "You can score" and the key line when they are off.
- Settings enabled in the menu; only Rules is "soon".
- Tests: unit `settings`, `Pace`, navigation; integration `settingsBook.test.ts`, `Settings.test.ts`;
  e2e `settings.spec.ts`.

## Deviations from the design

- `pwa.spec.ts` (021's) waits for the menu and its fonts before each reload — the user's word: with
  four stores read before the first screen its own reload cancelled the fonts in nearly every run.

## What this step proved

- The same bot turn under Fast takes under three quarters of Normal's time in Chromium and WebKit,
  and the setting survives a reload.

## Deferred

- Sound, animation, language (`POLISH`). The Rules screen.

## For the next step

- A change saved behind the screen is in IndexedDB a moment later: an e2e that navigates right after
  one waits for it (`scores.spec.ts`, `settings.spec.ts`).
