# 023-high-scores — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (typecheck, lint, unit 707, integration 288, e2e 106 + 30
skipped by design — on its second run: `pwa.spec.ts`'s offline test is flaky, before this step too;
`scores.spec.ts` in Chromium and WebKit at both sizes and at 960×655)  ·  **Commits:** one named
`023-high-scores`
**Capability advanced:** `SAVE` — done: a match kept (022), the high scores (023). On
https://home.gekht.us/e/yacht/; the user played it (2026-12-13): nothing to change in the high scores;
the match screen's findings are step 024.

## What shipped

- **The rules** (D-048, `GAME-DESIGN.md` §7.4). Six rows — Solo, Battle, Duplicate, each Classic and
  Color — a row its best Grand total. Every finished match counts, Battle and Duplicate won or lost;
  face to face does not. A new best is marked at the end with the previous one, or as the row's first.
  The table clears, all rows, after a question.
- **The table:** `save/highScores.ts` — `ROWS`, `rowOf(setup)`, `consider` (a higher total replaces,
  an equal one does not), `parseHighScores` checks storage's data whole, `storedScores` (format 1).
- **Storage:** `save/MatchStore.ts` — `Store<T>`, `idbStore(factory, persist, key)`: the kept match
  under `match`, the table under `scores`, one database at version 1. `save/scoreKeeper.ts` —
  `ScoreBook` (the table in memory, saved behind each new best; clear) and `keepScores` (a session's
  match counted once at its end, Play again a new one). `main.ts` reads both stores at once before
  mounting.
- **Screens:** `menu/HighScores.svelte` (UI.md 1e, 1d), `menu/Question.svelte` — the new game's
  question and the clear question in one (from `NewGameQuestion.svelte`); the mark in `MatchEnd`
  (6b, 4b); High scores enabled in the menu; `navigation.ts` — `highScores`, `askClear`,
  `answerClear`, `back` from the high scores. The Free game badge "1–2" (D-042). Sketches: Phone 1e,
  1f, 6b, Full screen 1d, 1e, 4b; the menus' boards with High scores and their mode lines.
- **Tests:** unit — `highScores` (rows, consider, parse), navigation. Integration — `scores.test.ts`
  (the two keys over `fake-indexeddb`, the book, the keeper — once a match, Play again, face to face, a
  Battle against the Magister, failing storage), `HighScores.test.ts` (the screen, Clear's question,
  the mark — first, over a lower best, none when the best stands). e2e — `scores.spec.ts`.

## Deviations from the design

- The two stores are read at once at start, so the first screen waits for the slower read only.
- At 960×655 the mark pushed a Color Battle's Grand total under the end's buttons, and the six rows
  ran below the window: on full screen the breakdown's lines, the end's gaps and the rows give way
  with the window's height; checked at 960×655.
- `ScoreBook` and `keepScores` share `scoreKeeper.ts`; the new-best strings are `newBest.*`; a stored
  score has no ceiling, a non-negative safe integer.
- `scores.spec.ts` waits for IndexedDB to hold the cleared table before reloading.

## What this step proved

- A finished match's total reaches its row once, and survives a reload, in Chromium and WebKit at
  both sizes; Clear asks with Cancel focused and Esc keeping the table.
- The kept match's storage is unchanged by a second key beside it (022's tests unchanged).

## Deferred

- Your record against each opponent — the menu's "soon" line; not D-048.
- A new version offered mid-match (D-045 keeps it on the menu).

## For the next step

- `Question.svelte` is the one modal question; a later "are you sure" uses it.
- `pwa.spec.ts`'s offline test fails about 1 run in 9 under load, on 022's app as on this one: its
  first reload can cancel fonts still loading, counted as failed requests. Left for the user to
  decide (a wait for the fonts before that reload would close it).
- `highScores.ts` and `scoreKeeper.ts` join the next mutation run (D-018).
