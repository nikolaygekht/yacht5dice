# 020-app-lineup — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | `lineUpOf` for each shape, the seats asserted by hand; `inTurnOrder` keeps two named people; a bot-only or three-seat line-up does not compile (`@ts-expect-error`). `matchView.outcome`: solo; a draw; seat 0 wins by N; seat 1 wins by N | the rules |
| 2 Component (jsdom) | The end says "You win" / "Margo wins" / "Anna wins" / "A draw" from the outcome (existing screen tests). A name typed `<b>Anna</b>` shows as those characters, with no `b` element, in the panel, the tray and the end | rendering |

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The shapes.** `LineUp` tuples; `lineUpFor` gone; the test support through `lineUpOf`; `modeName` takes `ModeName` | `tsc`; layer 1; every app test green |
| 2 | **The outcome.** `matchView.outcome` from `standings`; `MatchEnd` reads it; "me" falls back to 0 | layer 1 red first; the end's screen tests green |
| 3 | **A name with markup** | layer 2 |
| 4 | **Close.** `npm run verify`; `SUMMARY.md`, README, `BUILD-PLAN.md` §4 | the gate |

## Gate

`npm run verify`.
