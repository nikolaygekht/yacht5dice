# 003-match — state

Live during phase 6 only. Short, current, and deleted-by-replacement rather than appended to
forever. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and decisions to
[`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** — (all six done)

## Done so far

- [x] step 1 — keyed seeds: `deriveSeed`, `PURPOSE`; the Python oracle extended first
- [x] step 2 — modes, standings, `DiceSupply`, `OwnDice`, `DuplicateScenario`; six rule codes
- [x] step 3 — `Scorecard.filled`, `Match`
- [x] step 4 — `ResultController` takes the card; `TurnController`; `Match.onTurn`
- [x] step 5 — engine exports; `engine/src/match/*.ts` under mutation
- [x] step 6 — the gate and its breaks (below)

## Measurements

- **Tests:** 136 unit, 41 engine integration (+1 app), 12 end-to-end — 59 new.
- **Coverage:** every file under `engine/src/` at 100% of statements, branches, functions and lines.
- **Mutation** (`scoring.ts`, `Scorecard.ts`, `rng.ts`, `match/*.ts`): 95.7% — 342 killed,
  10 timeouts, 16 survived, all error *messages* emptied; the contract is the rule code, which every
  test asserts. Three earlier survivors changed the code instead: `standings` sorted ties by seat
  although the sort is stable and the input already in seat order (the tie-break went); `Match`
  had two guards on a seat index that cannot be out of range (one index lookup now, in `onTurn`).
- **Breaks** (each made with the file copied aside, restored and checked by `md5sum`):

  | Break | Failing tests | Typecheck |
  |---|---|---|
  | Turn order skips a seat | 3 `Match` unit (order, dice, seat on turn); M1, all three M2, all three M3, M4, one M8 — every test where seat 1 must play | pass |
  | Duplicate gives the bot other dice | 2 `DuplicateScenario` unit; the three M3 | pass |
  | One stream shared by all seats | 2 `OwnDice` unit; M4 | pass |
  | A tie given two places | 3 `standings` unit, `Match` standings; M2 Free game and Duplicate, M3 whole match | pass |

## Notes for the next session

- `sfc32_oracle.py` now prints `deriveSeed` vectors, Duplicate turn 1 and own dice; run it with
  `PYTHONIOENCODING=utf-8` on Windows.
- A test plays a match with chosen dice by giving `Match` its own `ModeRules` (the mode's line-up
  rule, scripted `dice`) — see `scripted()` in `TurnController.test.ts`.

## Deviations from the plan

- **`Match.onTurn`** (the seat whose turn is due) added in sub-step 4: `TurnController` needs that
  seat's card, and indexing `seats` by `current.seat` in the controller was the match's business.
  `DESIGN.md` updated.
- **`TurnController`'s tests were first seen red on the stub's exception, not on assertions**: an
  inert `begin()` would have looped forever in `while (!match.isOver)`. The breaks above stand in:
  each reddens the controller tests that name its promise.
- Step 002's two worked cards moved to `test/support/turns.ts` so the match tests reuse them.

## Blockers

None.
