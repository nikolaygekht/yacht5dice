# 023-high-scores — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | `highScores`: `rowOf` for every mode and rules, none face to face; `consider` — the first score in a row, higher replaces, equal and lower do not; `parseHighScores` round-trips and refuses each malformed field. `navigation`: High scores opens the screen, Back returns; the clear question opens, Cancel, Clear | the rules |
| 2 Component (jsdom) | The score keeper: a solo match to its end saves its total once; Play again is a new match; face to face saves nothing. `MatchEnd`: the mark for a new best with the previous, the first in a row, none otherwise. `HighScores`: six rows, empty ones shown so, Clear disabled while empty, the question, Cancel focused, Esc cancels. The menu's High scores enabled. The keyed store over `fake-indexeddb`: the scores and the kept match side by side | the wiring |
| 3 Fault injection | Storage that throws on save or load: the match ends, the mark shows, the screen shows the table in memory; data that is not a table | what a normal game does not produce |
| 4 Acceptance (Playwright) | `scores.spec.ts`, Chromium and WebKit at both sizes: a solo match to its end — "New high score", the screen shows the total in Solo · Classic, after a reload too; Clear asks, Cancel keeps, Clear empties | real IndexedDB, real reloads |

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The sketches.** High scores (phone, full screen) with its empty rows and the clear question; the new-best mark at the end (phone, full screen); High scores enabled in the menus; the menus' stale Free game and Duplicate lines. `UI.md`; the canvas republished | the user's review |
| 2 | **The table.** `highScores.ts` | layer 1 red first |
| 3 | **The store and the keeper.** The keyed store, `scoreKeeper.ts` | layers 2–3 |
| 4 | **The screens.** `Question`, `HighScores`, the mark in `MatchEnd`, navigation, the menu, the strings | layers 1–3; 022's question tests through `Question` |
| 5 | **Acceptance.** `scores.spec.ts` | layer 4 |
| 6 | **Close.** `npm run verify`; put on https://home.gekht.us/e/yacht/ for the user to play by hand; `SUMMARY.md`, README, `BUILD-PLAN.md` §4 | the gate |

## Gate

`npm run verify` with `scores.spec.ts` in Chromium and WebKit.

## Risks

- **A total counted twice** (a re-render at the end, Continue of a match already counted) — the keeper
  counts a seed once, and a finished match is never kept (D-047), so it cannot be continued.
- **The kept match's store changed under it** — the keyed store keeps the match's key and the database
  version; 022's store tests run unchanged.
