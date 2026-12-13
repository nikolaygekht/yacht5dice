# 028-free-joker — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | `scoring`: under the Joker every empty box legal; an upper box five of its face (Sixes 30, Aces 5); lower boxes at full value; Three/Four of a Kind and Chance the sum; Color's boxes; no Joker while Yacht is empty. The bot's Joker tests turned round | the rule |
| 2 Component | `ResultController`: any empty box takes a second Yacht; the whole matches of `turns.ts` by their totals. The app: a Joker Yacht can go in any box, at full value | the wiring |
| Regression | 018's snapshot of every decision: changed only in matches with a Yacht on a filled Yacht box | that nothing else moved |
| Measurement | `sim check`, `sim dominance` in both modes (`--workers 16`) | the tiers and no dominated choice under the new rule |

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The rule** — `scoring.ts`, red first; the orphans | layer 1 |
| 2 | **The rest turned round** — the engine's, the bot's and the app's tests; the comments | layers 1–2 |
| 3 | **The snapshot** — which matches changed, each with such a Yacht; regenerated | regression |
| 4 | **The measurement** — `sim check`, `sim dominance`; a failure goes to the user | measurement |
| 5 | **Close** — `npm run verify`; `SUMMARY.md`, README, `BUILD-PLAN.md` §4 | the gate |

## Gate

`npm run verify`; `sim check` and `sim dominance` in both modes.
