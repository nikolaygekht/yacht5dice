# 025-opponents — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | `results`: a win, a loss, a draw added to the right opponent and row; best only if higher; `parseResults` round-trips and refuses each malformed part. `navigation`: Opponents from the menu, choosing one, Back; Battle → and Duplicate → open the new game set for them | the rules |
| 2 Component (jsdom) | The keeper: a Battle to its end records the outcome and total against that bot, once; solo and face to face record none. The screen: the chosen card, the record cells and "no game yet", choosing another, the two buttons. The menu's Opponents enabled. The store's three keys side by side | the wiring |
| 3 Fault injection | Storage failing: the match ends, the screen shows the record in memory | |
| 4 Acceptance (Playwright) | `opponents.spec.ts`: a Battle played to its end shows on the screen after a reload; Duplicate → opens the new game on Duplicate | real storage, real layout |

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The sketches.** Phone 1g, Full screen 1f; Opponents enabled in the menus; `UI.md`; republished | the user's review |
| 2 | **The record.** `results.ts` | layer 1 red first |
| 3 | **The store and the keeper.** | layers 2–3 |
| 4 | **The screen.** `Opponents.svelte`, navigation, the menu, the strings | layers 1–2 |
| 5 | **Acceptance.** `opponents.spec.ts` | layer 4 |
| 6 | **Close.** `npm run verify`; on the website; `SUMMARY.md`, README, `BUILD-PLAN.md` §4 | the gate |

## Gate

`npm run verify` with `opponents.spec.ts` in Chromium and WebKit.
