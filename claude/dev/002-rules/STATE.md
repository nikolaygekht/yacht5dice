# 002-rules — state

Live during phase 6 only. Short, current, and deleted-by-replacement rather than appended to
forever. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and decisions to
[`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** — (all seven done)

## Done so far

- [x] step 1 — rules and dice; StrykerJS dry run on `combinations.ts` (48 / 48 killed): the Vitest 5
  risk is retired
- [x] step 2 — the generator; the TypeScript `sfc32` matched the independent Python oracle on the
  first run
- [x] step 3 — the card (moved before scoring, see Deviations)
- [x] step 4 — scoring, legal boxes, the Joker, bonuses
- [x] step 5 — the controllers; `integration` (Node) and `integration-dom` (jsdom) projects
- [x] step 6 — engine exports, `npm run mutation`, `BUILD-PLAN.md` §3.2 names `sfc32`
- [x] step 7 — the gate and its breaks (below)

## Measurements

- **Tests:** 93 unit, 25 engine integration (+1 app), 12 end-to-end. The random-play property test
  (10,000 matches per mode) takes about a second, so it stays in `verify` at full size.
- **Coverage:** every file under `engine/src/` at 100% of statements, branches, functions and lines.
- **Mutation** (`scoring.ts`, `Scorecard.ts`, `rng.ts`): 98.1% — 199 killed, 10 timeouts, 4 survived.
  The four survivors are error *messages* emptied (`rng.ts` seed message, three in `Scorecard.ts`);
  the contract is the rule code (`boxFilled`, …), which every test asserts. They stay.
  Two earlier survivors were dealt with: `redFlush` always scoring 35 exposed a real gap — no test
  scored a non-red roll in Red Flush; now every Flush box is tested against every colour. And
  `yachtBox !== null && yachtBox > 0` had an equivalent mutant (`null > 0` is false anyway) —
  the code was simplified to one comparison.
- **Breaks** (each made with the file copied aside, restored and checked by `md5sum`):

  | Break | Failing tests | Typecheck, lint |
  |---|---|---|
  | Full House scores 26 (config) | 3 scoring unit, Classic and Color playthroughs, one ResultController | pass |
  | Joker check skipped | 3 Joker unit, ScoringController Joker, 2 ResultController refusals | pass |
  | Upper bonus at 64 | the "+35 at 63" unit only (the playthroughs score 66 — correctly unaffected) | pass |
  | A held die takes a new face | the `Die` unit only | pass |
  | `% n` without rejection | the two G9 tests only | pass |
  | `sfc32` rotation 21 → 20 | the four known-answer tests only | pass |

## Notes for the next session

- `test:integration` runs `--project=integration*`; a new integration project must keep the prefix.
- Mutation reports go to `reports/` (ignored); `npm run mutation` takes about 20 seconds.

## Deviations from the plan

- **Sub-steps 3 and 4 swapped**: the scoring rules read the card (the Joker looks at the Yacht box),
  so the card came first. `PLAN.md` updated.
- **The integration project split in two**: `integration` (engine, Node) and `integration-dom`
  (app, jsdom), both run by `test:integration`. `PLAN.md` updated.
- **Design revised before execution** (user review): holding moved from `RollController` to the die
  itself, totals from `ResultController` to the card; things are objects that guard their own
  invariants, rules are functions over values. Recorded in `DESIGN.md` §Decisions, D-010 and
  `DEV_APPROACH.md` §3.1.

## Blockers

None.
