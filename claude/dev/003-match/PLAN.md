# 003-match — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

Engine tests only; `app` and `e2e` do not change. Unit tests in `engine/test/unit/`, controller tests
in `engine/test/integration/`, both mirroring `engine/src/` (D-009).

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (`unit`, Node) | `deriveSeed` — known answers from the Python oracle, refuses a bad seed, distinct seeds for seats 0…3 and the scenario over match seeds 0…9,999 (M9). `standings` over hand-made cards — distinct totals, a tie for first, a tie in the middle, all equal (M6). The modes' line-up rules (M7). `OwnDice` — a seat's dice do not move when another seat draws (M4, small). `DuplicateScenario` — turn 1 of a seed against the oracle's dice; every seat gets the same source for a round (M3, small). `Match` with a stub supply — `current` from (1, 0) to the end, `advance()` refused before the box is written and after the end, `isOver`, `dice` is the supply's source for the turn that is due. `Scorecard.filled` | Each rule and each guard on its own, with no controller in the way |
| 2 Integration (`integration`, Node) | `TurnController` over whole matches: the (round, seat) sequence of a 3-seat Free game (M1); Free game (3 seats, Classic), Battle (Color) and Duplicate (Classic) with scripted dice and totals and standings worked out by hand (M2); Duplicate with the real scenario — two seats holding the same, then different dice, compared die by die with the oracle (M3), and a whole match where both seats play the same way ending with equal cards; Free game with real dice — seat 1's dice are the same whatever seat 0 holds (M4); replay — a match played twice from one seed, every die and card equal; another seed, other dice (M5). `ResultController` tests rebuilt on a card it is given | That the controller sequences match, dice and card correctly over whole matches in every mode |
| 3 Fault injection (`integration`, Node) | `begin` twice, `begin` after the end, `finish` with no turn, `finish` before a roll, `finish` into an illegal box (turn stays open, a legal box then goes through), `advance` before the box is written — each refused with its rule code, and the match, the card and the open turn as they were (M8) | What no legal match produces |
| 4 Acceptance | **None this step**: no interface and no bot. `test:e2e` still runs in the gate and must stay green | — |

**Expected values.**
- `deriveSeed` vectors and the turn-1 Duplicate dice — from `sfc32_oracle.py`, extended from the
  specification written in `rng.ts`'s header (`deriveSeed`) and `RandomDiceSource.ts` (the 0…17
  draw, rejection above `2³² − 2³² mod 18`). The oracle is written before the TypeScript.
- Totals and standings of the whole matches — worked by hand in the test, turn by turn; seat 0 of
  Free game and Duplicate reuses step 002's Classic card (414), Battle its Color card (734).
- Turn order — written out from §2.2: rounds 1…N, seats in line-up order.

## Steps

Each sub-step starts from a failing test and ends with `typecheck`, `lint` and the fast tests green.

| # | Step | Verify by |
|---|---|---|
| 1 | **Keyed seeds.** `deriveSeed` and `PURPOSE` specified in `rng.ts`'s header; the Python oracle extended (seeds, and a Duplicate turn); then the TypeScript | M9 green |
| 2 | **Rules of the match.** `match/modes.ts` (line-ups), `match/standings.ts`, `match/DiceSupply.ts`, `match/OwnDice.ts`, `match/DuplicateScenario.ts`; new rule codes in `RuleViolation.ts` | M6, M7 and the supplies' unit tests green |
| 3 | **The match.** `Scorecard.filled`; `match/Match.ts` | `Match` unit tests green |
| 4 | **The controllers.** `ResultController` takes the card (its tests and `playthrough.test.ts` follow); `match/TurnController.ts` | M1–M5, M8 green; step 002's tests still green |
| 5 | **Surface and mutation.** `engine/src/index.ts` exports; the `match/` files added to `stryker.config.json` | `npm run mutation` runs; survivors killed or explained in `STATE.md` |
| 6 | **Prove the gate, close the step.** The breaks of `DESIGN.md` §Acceptance, each reddening only its tests; `SUMMARY.md`, `BUILD-PLAN.md` §4, `claude/dev/README.md`, root `STATE.md` | Every break behaves as expected; `npm run verify` green |

## Gate

```
npm run verify
```

exits 0, with every test of `DESIGN.md` §Acceptance among those it runs.

## Risks

| Risk | Cheapest early exposure |
|---|---|
| `deriveSeed` gives correlated seeds for neighbouring keys, so seats' dice look alike | M9 distinctness over 10,000 match seeds in sub-step 1; the hash is fmix32, whose avalanche is published |
| Hand-working three whole matches is long and easy to get wrong | Reuse step 002's worked cards (414, 734) for one seat each; the other seats score one simple roll throughout, worked out once |
| The Duplicate scenario indexes rolls from 0 where §7.3 counts from 1, or by seat | The oracle prints turn 1 as `S[1][1..3][0..4]`; M3 compares positions one by one |
