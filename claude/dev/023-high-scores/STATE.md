# 023-high-scores — state

Live during phase 6 only. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and
decisions to [`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** —

## Done so far

- [ ] step 1 — the sketches and the canvas republished (version `1797179144-80d8`): Phone 1e
  (`HighScores.dc.html`), 1f (`HighScoresClear`), 6b (`EndBest`), Full screen 1d (`DeskHighScores`),
  1e (`DeskHighScoresClear`), 4b (`DeskEndBest`); High scores enabled in the six menu boards, the
  full-screen menus' mode lines from the app's strings; `UI.md`. Reviewed by the user: as drawn; the
  Free game badge "1–2" (D-042) — the app's string and four boards, republished (`1797180306-d3a6`)
- [x] step 2 — `save/highScores.ts` (`ROWS`, `rowOf`, `consider`, `parseHighScores`, `storedScores`);
  layer 1 red first (27 tests)
- [x] step 3 — `idbStore` keyed (`Store<T>`, `match` and `scores`), `save/scoreKeeper.ts` (`ScoreBook`,
  `keepScores`); `scores.test.ts`: the two keys side by side, a new best saved, clear, a match counted
  once at its end, Play again, face to face in none, a Battle against the Magister counted; failing
  storage (layer 3)
- [x] step 4 — `Question.svelte` (from `NewGameQuestion.svelte`), `HighScores.svelte`, the mark in
  `MatchEnd`, `navigation` (`highScores`, `askClear`, `answerClear`, `back`), High scores enabled in
  the menu, the strings; `main.ts` reads the table with the kept match. `HighScores.test.ts`; the
  menu's test changed where D-048 enables High scores
- [x] step 5 — `scores.spec.ts`: a solo match's end marked, the screen after a reload, Clear asks
  (Cancel focused, Esc keeps), Clear empties; at 960×655 a Color Battle's end keeps its Grand total
  above the buttons, the six rows and Clear on screen. Screenshots looked at: 1440×900, 390×844,
  960×655, 959×655
- [x] step 6 — typecheck, lint, unit 707, integration 288, e2e 106 + 30 skipped by design (the e2e
  green on its second run: `pwa.spec.ts`'s flake, below); on https://home.gekht.us/e/yacht/;
  `SUMMARY.md`, README, `BUILD-PLAN.md` §4. The user played it (2026-12-13): the high scores as
  built; what the play found is the match screen's, step 024

## Measurements

Coverage (v8, unit + integration) on the files changed: `highScores.ts`, `navigation.ts`,
`HighScores.svelte`, `strings/index.ts` 100%; `scoreKeeper.ts` 100% lines, 92% branches (a match with
no person — none of the line-ups has one); `MatchStore.ts` 93% lines (the database failing to open,
022's); `Question.svelte` 100% lines; `MatchEnd.svelte` 98%; `MainMenu.svelte` 100% lines. Mutation:
not this step (D-018) — `highScores.ts` and `scoreKeeper.ts` join the next periodic run.

## Notes for the next session

## Deviations from the plan

- **The two stores are read at once** at start (`Promise.all`), so the first screen waits for the
  slower read, not for the two in turn.
- **`pwa.spec.ts`'s offline test is flaky under load — before this step too.** Its first reload, right
  after the service worker is ready, can cancel fonts still loading, which it counts as failed
  requests. Repeated 3 × 3 projects at 6 workers it failed 1 in 9 on the committed app (022) as on
  this one; in the full suite it failed in one of four runs. Step 021's test, left as it is: the
  user's to decide.
- **`scores.spec.ts` waits for IndexedDB** to hold the cleared table before it reloads: Clear's save
  runs behind the screen, and a reload a few milliseconds after it could come before the write.
- **The full screen at 960×655** (D-039): the new-best mark pushed a Color Battle's Grand total under
  the end's buttons, and the six rows ran 33 px below the window. On full screen the breakdown's lines,
  the end's gaps and the rows now give way with the window's height (as drawn at 900 high);
  `scores.spec.ts` checks both at 960×655.
- **No ceiling on a stored score**: a non-negative safe integer, not a round bound.
- **`ScoreBook` and `keepScores` share `scoreKeeper.ts`**: the table in memory and the keeper that
  feeds it; `DESIGN.md` updated.
- **The string keys `newBest.*`**: `best.*` was the "You can score" hints'.

## Blockers
