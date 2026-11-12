# 002-rules — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

Engine tests only; `app` and `e2e` do not change. Unit tests in `engine/test/unit/`, controller tests
in `engine/test/integration/`, both mirroring `engine/src/` (D-009).

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (`unit`, Node) | Combinations — a roll per definition and edge, and the 7,776-roll oracle (R1). `scoreFor` per box, Classic and Color (R2). `legalBoxes` and the three Joker cases (R3). `bonusesFor` (R4). The things: `Die` — hold, release, `land` refused while held, locked after the last roll; `DiceSet` — five dice, `values`, `allHeld`, `lock`; `Scorecard` — write once, bonus counts, `totals` (R5), `isComplete` (C3). A config with other point values (R6). The generator, G1–G9. An entity's own refusals — a seed out of range, `land` on a held die, a box written twice — are unit tests too | Every rule and every edge, at microsecond speed, with no controller in the way |
| 2 Integration (`integration`, Node) | Controllers over a scripted `DiceSource`: a whole Classic match and a whole Color match with totals worked out by hand (C1); a held die keeps its face through a roll, a released one is rolled again (C3); `RandomDiceSource` — same seed and holds, same turn (C4). **A random-play property test**: 10,000 matches per mode with `RandomDiceSource` and random legal choices — no `RuleViolation`, the card complete after 13 / 17 turns, grand total = upper + lower, totals within their bounds | That the controllers sequence the entities correctly over a whole match, and that no legal path through the rules ever reaches an illegal state |
| 3 Fault injection (`integration`, Node) | Every illegal action in the middle of a turn or a match — a fourth roll, a roll with all five held, a hold or release after the last roll, committing a filled box, committing outside the legal set with and without the Joker — throws `RuleViolation` **and leaves the dice and the card as they were** (C2) | What no legal game produces |
| 4 Acceptance | **None this step**: no interface and no bot. Rules acceptance at scale is the simulator's (`SIM`); `test:e2e` still runs in the gate and must stay green | — |

**Expected values.**
- Scores and totals — worked by hand from `GAME-DESIGN.md`, the section cited in the test; for the
  whole-match tests the arithmetic is written out in the test, turn by turn.
- Combination counts over 7,776 rolls — textbook counts, confirmed by a separate brute force in
  Python (6 / 240 / 300 / 156 / 1,656 / 1,200).
- `sfc32` known-answer vector — from an independent Python implementation written from the published
  algorithm (PractRand's `sfc32`) and the seeding spelled out in `rng.ts`'s header; the script is
  kept in the test's comment so the vector can be regenerated.
- χ² thresholds — 0.1% critical values of the χ² distribution: 20.52 (df 5), 40.79 (df 17), 66.62
  (df 35).
- Bounds — invariants: 375 / 495 without bonuses (§4.5, §5.2), totals equal to the sum of their
  parts.

## Steps

Each sub-step starts from a failing test and ends with `typecheck`, `lint` and the fast tests green,
and coverage of the files it changed recorded in `STATE.md`.

| # | Step | Verify by |
|---|---|---|
| 1 | **Rules and dice.** `rules/boxes.ts`, `rules/config.ts` (`classicRules`, `colorRules`), `rules/RuleViolation.ts`, `dice/Die.ts`, `dice/DiceSet.ts`, `dice/combinations.ts` | R1 green, including the 7,776-roll oracle; the `Die` and `DiceSet` unit tests green |
| 2 | **The generator.** The independent Python `sfc32` first, for the known-answer vector; then `random/rng.ts` (`createRng`, rejection sampling) and `random/RandomDiceSource.ts`; `DiceSource` interface | G1–G9 green |
| 3 | **The card.** `result/Scorecard.ts` — write once, bonus counts, `totals`, `isComplete` — first, because the scoring rules read the card | R5 green |
| 4 | **Scoring.** `scoring/scoring.ts` — `scoreFor`, `legalBoxes`, Joker, `bonusesFor` | R2, R3, R4, R6 green |
| 5 | **The controllers.** `DiceSource`, `RollController`, `ScoringController`, `ResultController`; `vitest.config.ts` gives `engine/test/integration/` its own Node project, `app/test/integration/` keeps jsdom, `test:integration` runs both (`--project=integration*`: `integration` in Node, `integration-dom` in jsdom) | C1–C4 and the layer 3 tests green; the random-play property test green |
| 6 | **Surface and mutation.** `engine/src/index.ts` exports (`DESIGN.md` §Public surface); StrykerJS with the Vitest runner, script `mutation`, on `scoring.ts`, `Scorecard.ts`, `rng.ts`; `BUILD-PLAN.md` §3.2 names `sfc32` | `npm run mutation` runs; survivors killed or explained in `STATE.md` |
| 7 | **Prove the gate, close the step.** The breaks of `DESIGN.md` §The gate, each reddening only its tests; `SUMMARY.md`, `BUILD-PLAN.md` §4, `claude/dev/README.md`, root `STATE.md` | Every break behaves as expected; `npm run verify` green |

## Gate

```
npm run verify
```

exits 0, with every test of `DESIGN.md` §Acceptance among those it runs.

## Risks

| Risk | Cheapest early exposure |
|---|---|
| `sfc32` seeding differs between descriptions (which word takes the seed, how many outputs are discarded), so a "known answer" from one source disagrees with another | Spell the seeding out in `rng.ts`'s header **before** writing either implementation; both the Python oracle and the TypeScript follow that text — sub-step 2 |
| A χ² test with a fixed seed fails on a correct generator (1 chance in 1,000 per test) | Each χ² test runs on several fixed seeds. If one fails, look at the p-value and the mapping before anything else, and record it; **never swap the seed for one that passes** |
| A case the rules do not settle turns up while writing scoring or the Joker | Stop and fix `GAME-DESIGN.md` first (`CLAUDE.md` ground rules); the rule is written there, then tested here |
| StrykerJS's Vitest runner with Vitest 5 and the multi-project config | Install and run a dry run on `combinations.ts` at the end of sub-step 1, not at the end of the step |
| The random-play test is slow (20,000 matches) | Measure in sub-step 5; if it takes over a few seconds, fewer matches in `verify` and the full count under a separate script |
