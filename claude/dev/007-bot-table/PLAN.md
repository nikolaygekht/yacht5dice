# 007-bot-table — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (`unit`) | profile and roster (T1); `maxScoreFor`, `Scorecard.copy`; `standings.ts` by hand (T3, T4); `Bot` close-out and `λ_eff` on hand-built views (T5); `runDuels`'s arithmetic | Each formula of §8.7 alone |
| 2 Integration (`integration`) | `Match.opponentsOf` and `viewFor` per mode; the Duplicate fairness test restated (T2); `playDuel`, `runDuels` with loose targets | That the views come from the match as the mode says, and the duel loop |
| 3 Fault injection | `riskMax` below `risk` or above 0.5 refused; a duel of an unknown profile refused by the CLI | — |
| 4 Acceptance | whole matches with opponents in `*.matches.test.ts` (T6); `sim effect` and `sim report` runs recorded (T7) | Legality at scale; what the standings are worth |

**The old B8 is restated, not deleted.** It required the bot's whole match to be the same whatever
the person did. With the standings the bot rightly sees the person's earlier turns, so the promise
is narrower and exact: the person's play *in the current Duplicate turn* changes nothing the bot
does in that turn (§8.1).

**Expected values** by hand from §8.7 with fixed tables; the effect of the standings is measured,
not asserted.

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **Parameters.** `tableAwareness`, `riskMax` in `profile.ts`, `roster.ts`; `maxScoreFor`; `Scorecard.copy` | T1 green; the roster test holds §9.1's new rows |
| 2 | **What the bot sees.** Modes, `Match.opponentsOf`, `BotView.opponents`; B8 restated | T2 green |
| 3 | **Standings.** `bot/standings.ts` | T3, T4 green |
| 4 | **Deciding with them.** `Bot` with `λ_eff` and the close-out | T5 green; every 004–005 test unchanged |
| 5 | **Duels.** `playDuel`, `runDuels`, the report's head-to-head, `sim effect`; the pool carries duels; T6 matches | T6 green; T7 runs recorded |
| 6 | **Mutation, breaks, close.** | survivors killed or explained; every break reddens its tests; `npm run verify` green |

## Gate

`npm run verify` exits 0, with every test of `DESIGN.md` §Acceptance among those it runs; T7's runs
in `STATE.md`.

## Risks

| Risk | Cheapest early exposure |
|---|---|
| The standings make the bot slower (projections for every decision) | Projections are a few dozen look-ups; time a decision in sub-step 4 |
| The measured effect is within the noise | The run states its interval; "no detectable effect at ±1%" is a finding for calibration, not a failure |
| The new tests of fairness pass vacuously (the bot never reads the standings in the scenario) | Use the Magister (`tableAwareness 1`) and check that the standings did move its `λ_eff` in that match |
