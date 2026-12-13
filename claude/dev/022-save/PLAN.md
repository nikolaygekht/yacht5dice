# 022-save — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | `replay`: a match played by a fixed policy, its actions replayed on a new match of the same seed — every card, the dice on the table and the turn equal, at every point of the match, Classic and Color, solo, Battle, Duplicate, face to face; a write into a filled box or a roll after three throws. `parseRecord`: a record round-trips; each malformed field refused. `navigation`: Menu goes straight to the menu; Start asks only when a match is kept; confirm, cancel; Continue | the rules |
| 2 Component (jsdom) | `MatchSession` from a record: the same view as the session it was taken from; a record taken mid bot turn resumes, the bot's card equal to the engine's played unbroken (Battle vs Margo, and a Duplicate). The keeper: a save after each action, cleared at the end. Screens with an in-memory store: Continue enabled only with a kept match, it opens it; Menu leaves without a question; New game's Start asks, Cancel keeps, Start replaces; a record that no longer plays is dropped and said once. `idbStore` over `fake-indexeddb`: save, load, clear | the wiring |
| 3 Fault injection | Storage that throws on save or load: the game plays on, nothing kept; data that is not a record | what a normal game does not produce |
| 4 Acceptance (Playwright) | `save.spec.ts`, Chromium and WebKit at both sizes: some turns, reload, Continue — the same card and dice, then to the end; a Battle reloaded in Margo's turn, her card Node's; reload offline (after the worker controls the page) | real IndexedDB, real reloads |

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The sketches.** The menu with Continue enabled (phone, full screen); the new game's question (phone, full screen); the leave boards marked superseded (D-047). `UI.md`; the canvas republished | the user's review |
| 2 | **The record and its replay.** `record.ts`, `replay.ts` | layer 1 red first |
| 3 | **The session records and resumes.** `MatchSession`, `BotTurnPlayer` | layer 2 |
| 4 | **The store and the keeper.** `MatchStore`, `idbStore` (`fake-indexeddb` added), `keeper` | layers 2–3 |
| 5 | **The screens.** Navigation without the leave question; Continue; the new game's question; the dropped record's line; the strings | layers 1–3; 015–021's tests changed where D-047 changes them |
| 6 | **Acceptance.** `save.spec.ts` | layer 4 |
| 7 | **Close.** `npm run verify`; put on https://home.gekht.us/e/yacht/ for the user to play by hand; `SUMMARY.md`, README, `BUILD-PLAN.md` §4 | the gate |

## Gate

`npm run verify` with `save.spec.ts` in Chromium and WebKit.

## Risks

- **A replay that differs** from the match played (an action recorded out of order, a hold missed)
  — layer 1 replays at every point of whole matches in every mode, and layer 2 resumes a bot's turn
  against the engine played unbroken.
- **WebKit's IndexedDB in Playwright** — exposed by the e2e at step 6; if it fails there, the reason
  is recorded and Safari is checked by hand.
