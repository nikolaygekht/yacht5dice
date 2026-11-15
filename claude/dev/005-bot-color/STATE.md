# 005-bot-color — state

Live during phase 6 only. Short, current, and deleted-by-replacement rather than appended to
forever. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and decisions to
[`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done (2026-11-15)
**Current sub-step:** — (closed; the record is `SUMMARY.md`)

## Done so far

- [x] design and plan (2026-11-15): exact `E_2` in Color by adding one die at a time (D-012); one
  search for both modes; timing in Node now, browser and phone in `APP-MATCH`
- [x] step 1 — space: `bot/diceSpace.ts`, C1 (8 tests)
- [x] step 2 — search on the space, Classic: `expectation.ts` rewritten, `outcomes.ts` and its 8
  tests removed; every 004 test passes with only the call changed (a table of `E_0` over the space)
- [x] step 3 — score now: `bot/scoreNow.ts`, C2 green on every Color and Classic multiset
- [x] step 4 — Color: the Python oracle extended (`expectation_oracle.py color`, ≈ 30 s); C3 by
  hand, against the oracle and colour-blind; `Bot` decides in Color at every horizon
- [x] step 5 — playing Color: every roster profile plays a whole Color match in Battle; Duplicate
  in Color with the Magister; a horizon-2 Color match replays from its seed
- [x] step 6 — mutation (below), the four breaks (below), `npm run verify`, the close

## Measurements

- **Spike** (throwaway, scratchpad, before the design): the recursion over 18 symbols, both levels
  with the second moment and the choice by `μ + λσ`, ≈ 17 ms in Node on this PC; a stand-in `E_0`
  over the 26,334 multisets 9 ms; the index tables, built with string keys, 330 ms.
- **Building the spaces** (number keys): Classic 0.7 ms, Color 78 ms median (88 ms the first time).
- **Classic decision**, horizon 2, every box open, two rolls left: **1.1 ms** median (004: 17 ms);
  horizon 1: 0.9 ms. Integration tests 1.3 s (004: 2.3 s).
- **Color decision**, every box open, two rolls left: horizon 2 **15.9 ms** median (24 ms the
  first), horizon 1 11.5 ms. A mid-range phone at ≈ 4× slower would be ≈ 64 ms — under the 100 ms
  budget; the real check is `APP-MATCH`'s.
- **Whole solo matches** (the Magister's parameters, median of 7 seeds): Classic h2 13 ms (004:
  185 ms), h1 12 ms; Color h2 429 ms, h1 340 ms; h0 under 1 ms in both.
- **Tests:** unit 237, integration 66 (5.4 s; Color matches ≈ 4 s of it), e2e 12. Coverage of
  `engine/src/` 100%.
- **Mutation, first run** (`bot/*.ts`, the whole suite, 23 min 51 s): 445 killed, **210
  timeouts**, 7 survived. The timeouts were the Color matches — a horizon-2 Color match takes many
  seconds under instrumentation, and a mutant whose first failing test came after one timed out —
  so they said nothing about which test caught what. A run on the unit tests alone (59 s) showed
  the true survivors. The user decided: the tests that play whole matches in volume move to
  `*.matches.test.ts` and `npm run mutation` leaves them out (D-013, `vitest.mutation.config.ts`).
- **Mutation, final** (`npm run mutation`, every configured file, **1 min 59 s**): 96.5% overall —
  975 killed, 20 timeouts, 36 survived; `bot/` 97.0%. The 20 timeouts are real: endless loops
  (`i--`, `k++`, `for (;;) {}` in `rng.ts`, a `rolled` step returned as `{}` so the test's loop
  never ends) and `scoreNow`'s colour memo never stored. **The 36 survivors:** 20 error
  *messages* — the 16 of 002–003 and 4 in `bot/` (`Bot.ts`, `BotTurnController.ts`, `BotView.ts`,
  `profile.ts`). 16 equivalent, all in `bot/`: from 004 — `naiveHold.ts` ×3, `profile.ts:62` (the
  `null` guard), `expectation.ts` `mask <= 32` and `u >= best.u`; new — `expectation.ts`
  `space.count + 1` (a start past the end reads `undefined` into a slot nobody reads);
  `diceSpace.ts` `#subsets` initial array, `x <= symbols` ×3 (one entry past the end, never read or
  overwritten by the next row) and the zero-count skip in `#subsetsOf` (kept: without it the Color
  build takes 169 ms, not 78); `scoreNow.ts` — every roll valued directly (`isYacht` → true: the
  direct value *is* the authority, only slower), the face and colour memos refilled every time, and
  the key built with `-=` (unique all the same).
  Removed by simpler code: `diceSpace.ts`'s `.fill(-1)` on cells never read.
- **Breaks** (each made with the file copied aside, restored and checked by `md5sum`; unit and all
  integration tests, 303):

  | Break | Failing tests | Typecheck |
  |---|---|---|
  | A face left out when a die is added (`expectation.ts`) | 14: the hand-worked `E_2`s, the five oracle positions and the colour-blind one, Classic and Color; `Bot` B4, B5, Color h2 (a one-roll hold that never needs the last face, like four fours wanting a four, stays right) | pass |
  | The Color space without colours (`diceSpace.ts`) | 11: C1 Color sizes, holds, rolls, `spaceFor`; C3 Red Flush by hand and both Color oracle positions; `Bot` Color h1, h2 | pass |
  | Yachts valued by the factorized rule (`scoreNow.ts`) | 8: all five C2; `Bot` Color h1, h2 (a Yacht on that card is a Joker Red Flush); the Joker inside the search | fails — the break's own `r.length === 0` on a five-tuple |
  | A position inside `E_2` worth its μ + λσ (`expectation.ts`) | 2: the two oracle positions with λ ≠ 0 at two rolls, Classic and Color | pass |

- **Gate** (2026-11-15): `npm run verify` passes — typecheck, lint, unit 237, integration 66, e2e 12.
- **`E_0` directly** over every Color multiset (`max V` over `legalBoxes`): ≈ 140 ms per card — more
  than the whole decision budget; hence `scoreNow`'s factorization (C2 proves it exact).

## Notes for the next session

- Timings: copy a file from the session scratchpad (`measure/*.measure.test.ts`) into
  `engine/test/unit/bot/`, run `npx vitest run --project unit --silent=false <file>`, delete it.
  The scratchpad does not survive the session: the scripts are short, rewrite them if needed.

## Deviations from the plan

- **C5 trimmed**: every profile plays one Color match, in Battle, not two (solo and Battle) — a
  horizon-2 Color match takes ≈ 0.45 s, and until 007 the bot sees no opponent, so solo adds nothing
  it would play differently. `DESIGN.md` C5 updated.
- **The Color search tests were green on their first run**: the search became mode-free in sub-step
  2, so C3 had nothing left to fail on in sub-step 4. The breaks of sub-step 6 stand in.
- **Volume tests split out** (D-013, the user's decision during the close): bots' whole matches
  moved to `BotTurnController.matches.test.ts`, random play to `playthrough.matches.test.ts`, the
  shared `play` helper to `test/support/play.ts`; `stryker.config.json` reads
  `vitest.mutation.config.ts`. `verify` runs every test as before.
- **The oracle's `E_2` reaches holds of three and four dice** (rerolling one or two), as planned; it
  runs in ≈ 30 s, not the minutes feared.

## Blockers

None.
