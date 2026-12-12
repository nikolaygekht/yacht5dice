# 019-match-turn — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | `TurnController.finish` returns round, seat, box, score — a legal zero 0, a Yacht bonus not in the box's score; a refused box returns nothing and leaves the turn open. `BotTurnController`'s scored step carries it. `decodeDecision`: an alternative scoring a written box, or holding after roll three, refused; `decodeCard`: bonuses beyond the written boxes, a Color bonus in Classic, a score beyond its box's most, refused. `matchView`: the heading's round is the shown bot turn's | the rules |
| 2 Component (jsdom) | `BotTurnPlayer`: a turn to its score at a controlled pace; skip; cancel during a pending answer; the fallback. `MatchSession`: a person's zero shown as 0 from the result; the heading during the bot's scoring beat (round 1) and after (round 2); the last round; 015's late-answer tests unchanged | the sequencing |
| 3 Fault injection (jsdom) | `WorkerDecider` with a fake port replying an illegal alternative: the fallback decides, the session's turn completes, no throw | #4 |
| 4 Acceptance (Playwright) | `keyboard.spec` (or `menu.spec`): Tab to Menu, Enter — before the first roll and after choosing a box — opens the question; the dice and the card unchanged. The keyboard-only playthrough unchanged | real focus, `:focus-visible` |

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The engine's result.** `commit` returns the score; `finish` a `TurnResult`; the scored step carries it | layer 1, red first |
| 2 | **The wire.** One legality check for every action; the card's bounds | layer 1 red first; layer 3 |
| 3 | **The bot's turn its own controller.** `BotTurnPlayer`; the session uses it and the results; `run` returns nothing | layer 2; 012–016's session tests green |
| 4 | **The round on screen.** `BotShown.round`; `matchView` | layers 1–2 red first |
| 5 | **The keys.** D-044; `App.svelte` | layer 4 red first; the keyboard playthrough green |
| 6 | **Close.** `npm run verify`; `SUMMARY.md`, README, `BUILD-PLAN.md` §4 | the gate |

## Gate

`npm run verify`.

## Risks

- **A bot turn's sequencing changes** with the move to `BotTurnPlayer`: 012–015's session tests and
  the Battle and Duplicate e2e (Margo's card equal to Node's) unchanged.
- **`:focus-visible` differs by engine** after a pointer click: the e2e runs in Chromium and WebKit.
