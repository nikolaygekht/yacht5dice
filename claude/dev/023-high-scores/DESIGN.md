# 023-high-scores — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The game keeps a person's best Grand total in six rows — Solo, Battle and Duplicate, each in Classic
and in Color — shows them on a High scores screen opened from the main menu, marks a new best at the
match's end with the previous one beside it, and clears them after a question (`GAME-DESIGN.md` §7.4,
D-048). **Verified by** e2e in Chromium and WebKit at both sizes: a solo match played to the end
shows "New high score", the screen shows its total in Solo · Classic, still after a reload; Clear asks,
Cancel keeps them, Clear empties them.

**Capability:** `SAVE` (`BUILD-PLAN.md` §4), its second half  ·  **Governing sections:**
`GAME-DESIGN.md` §7.4 / `UI.md` §2 / D-047, D-048

## Not in this step

- **A list of best games, dates, opponents** (D-048: a row is its best score only).
- **Your record against each opponent** — the menu's "soon" line stays as it is: not what D-048 is.
- **Face to face** in the table (§7.4).
- **A new version offered mid-match** (D-045 keeps it on the menu).

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `app/src/save/highScores.ts` | Entity | `HighScores` — the six rows' best totals; `rowOf(setup)` names a match's row (none face to face); `consider(scores, row, total)` gives the new table and whether it is a new best, with the previous; `parseHighScores` checks data read from storage, whole, or refuses it | data from storage is untrusted |
| `app/src/save/MatchStore.ts` | Boundary | `Store<T>` — one value under a key of the game's IndexedDB store, load, save, clear; `idbStore(factory, persist, key)`: the kept match (D-047) under `match`, the high scores under `scores` | the only place IndexedDB appears; the database's version unchanged |
| `app/src/save/scoreKeeper.ts` | Controller | `ScoreBook`: the table in memory, a new best saved behind it, clear. `keepScores`: when a session's match ends, records the person's total once for that match and tells the end what it set | failing storage never stops the game |
| `app/src/match/MatchEnd.svelte` | Boundary (view) | The new-best mark under the result: "New high score", the row, the previous best or "the first score in this row" | shown only for a new best |
| `app/src/menu/HighScores.svelte` | Boundary (view) | The six rows, each its mode, its rules and its best or none; Clear high scores, disabled while every row is empty | |
| `app/src/menu/Question.svelte` | Boundary (view) | A modal question — title, text, confirm and Cancel, Cancel focused, Esc cancels — for the new game's question (D-047) and the clear question | `NewGameQuestion.svelte` becomes its use |
| `app/src/navigation.ts` | Entity | A `scores` screen: from the menu's High scores, back to the menu; the clear question open or not | |
| `app/src/menu/MainMenu.svelte` | Boundary (view) | High scores enabled | |
| `app/src/App.svelte`, `app/src/main.ts` | Boundary / root | The table read before the menu shows, with the kept match; the score keeper on every session | |

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| storage | the keyed store | an in-memory fake; `fake-indexeddb` for IndexedDB | the screen, the mark, Clear; the round trip beside the kept match |
| storage failures | the keyed store | one that throws on save or load | the game plays on, the table in memory only |
| the page | the browser | Playwright: a match to the end, reload | the gate |

## Decisions

- **The table lives in memory, read once at start** with the kept match: the end's mark needs no wait
  on storage; each new best is saved behind it.
- **Once a match**: the keeper considers a match's total the first time its view is over, keyed by the
  session's seed — "Play again" is a new match, a re-render is not.
- **Every finished match counts, however it was opened** — the menus, Continue, or an address naming
  a match (D-041): the score is the person's either way.
- **One question component**: the clear question and the new game's question differ only in their
  words and the confirm's label.

## Open questions

- None — the sketches' review may add some.
