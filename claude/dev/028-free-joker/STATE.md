# 028-free-joker — state

Live during phase 6 only. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and
decisions to [`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** —

## Done so far

- [x] step 1 — `scoring.ts`: `scoreFor` an upper box under the Joker five of its face; `legalBoxes` the
  empty boxes. `scoring.test.ts` rewritten from the new §4.4, red first (4 red, then green). The
  orphans: `boxNotLegal` gone from `RuleCode` and `ResultController`; `upperBoxFor` stays — the
  quirk of Mrs. Pemberton reads it
- [x] step 2 — turned round: `ResultController.test.ts` (a second Yacht in Sixes 30 with its bonus;
  in Aces 5 with Yacht 0), `ScoringController.test.ts` (every empty box offered), `Bot.test.ts` (the
  bot weighs every box; "score now" at least Large Straight + the bonus), `matchView.test.ts`,
  `App.test.ts`, `selection.test.ts`; the comments in `scoreNow.ts`, `matchView.ts`. A search of
  the bot, the simulator and the app for an upper box scored another way: none — `naiveHold`,
  `standings`' bounds and the quirks score nothing
- [x] step 3 — the snapshots of 018 and 013: every decision traced under the old and the new engine
  — 72 of the 80 matches moved, each first after the deciding bot's Yacht box was filled; 8 did not
  move; rewritten (`EVERY_LAYER`, `RISK_ZERO_SNAPSHOT`)
- [x] step 4 — measured, `--workers 16`: `sim check classic` passes (234 s, 49 500 matches);
  `sim check color` passes (3141 s, 98 500 matches; the Magister 333.9 ± 1.9); `sim dominance
  classic`: 0 of 61 630 holds; `sim dominance color`: 0 of 77 305 holds (2148 s)
- [x] step 5 — `npm run verify` with 027; `SUMMARY.md`, README, `BUILD-PLAN.md` §4

## Measurements

The engine's changed lines are each under a test of their layer. Mutation: `scoring.ts` joins the
next periodic run (D-018).

## Deviations from the plan

- None.
