# 007-bot-table — state

Live during phase 6 only. Short, current, and deleted-by-replacement rather than appended to
forever. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and decisions to
[`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done (2026-11-20)
**Current sub-step:** — (closed; the record is `SUMMARY.md`)

## Done so far

- [x] design and plan (2026-11-19): the user's answers in D-016 — `riskMax` per character (default
  0.5), λ_eff in [−0.5, riskMax]; opponents as they stand except Duplicate (round start); the
  maximum possible without Yacht bonuses; real duels in the simulator. `GAME-DESIGN.md` §8.6, §8.7,
  §9.1 updated; the projection's double-counted bonus corrected
- [x] step 1 — parameters: `tableAwareness`, `riskMax` (checked `risk ≤ riskMax ≤ 0.5`), the roster
  per §9.1; `maxScoreFor`; `Scorecard.copy`
- [x] step 2 — what the bot sees: `ModeRules.opponentsAtRoundStart` (Duplicate), `Match.opponentsOf`
  with round-start copies, `BotView.opponents`; B8 restated as T2
- [x] step 3 — standings: `bot/standings.ts` (13 tests by hand)
- [x] step 4 — deciding with them: `Bot` closes out on its last turn and uses λ_eff throughout; every
  004–005 test unchanged
- [x] step 5 — duels: `playDuel` (Free game of two bots, the first seat alternating with the
  index), `runDuels` (until the win share's half-width), `MatchRunner.duels` through the pool and
  the worker, `winShare` (replacing the solo-match `headToHead`), the report's head-to-heads as
  duels (±2%), `sim effect <mode>` (±1%); T6 two- and three-bot matches. All green. Runs below.
  The dynamic risk's cost answered by the user (D-017): it stays; the Magister reads the standings
  at 0.5, Margo at 1
- [x] step 6 — mutation, breaks, `npm run verify`, the close

## Measurements

- **What reading the standings is worth** (`sim effect`, the Magister with `tableAwareness` 1
  against himself with 0, measured tables, seed 2026, 10,000 duels each):

  | | win share of the reader | means: reading / not | time |
  |---|---|---|---|
  | Classic | **48.6% ± 1.0%** | 235.9 / 244.4 | 42 s |
  | Color | **48.8% ± 1.0%** | 323.4 / 333.1 | 429 s |

  §8.7's dynamic risk, as written, makes the Magister **worse**: about −9 points a match and −1.3
  points of win share. **At `tableAwareness` 0.5** (D-017, the roster now): Classic 49.3% ± 1.0%,
  means 239.7 / 244.4 (40 s); Color 49.9% ± 1.0%, 328.4 / 333.1 (427 s) — about 5 points a match,
  the win share within the noise in Color. The code matches §8.7 (the formulas are tested by hand). Likely cause: the
  leader "plays safe" (λ down to −0.4) from early on, giving up mean for a smaller spread, while the
  opponent's spread stays large — a trade that loses. Not yet measured: which half hurts.
- **Reports** (`sim report`, head-to-heads now real duels, ±2%): solo stats as in 006 (the solo
  bot has no opponents). Duels, each over the one before:

  | | Classic | Color |
  |---|---|---|
  | Mrs. Pemberton over Timmy | 41.6% | 23.9% |
  | Lenny over Mrs. Pemberton | 91.0% | 98.6% |
  | Iris over Lenny | 56.0% | 53.4% |
  | Frank over Iris | 53.3% (target ≥ 60%) | 36.5% (Iris 63.5%: target met) |
  | Margo over Frank | 49.3% | 62.3% |
  | the Magister over Margo | 50.2% | 49.0% |

  93 s Classic, 898 s Color. Decision time p95 ≈ 4 ms Classic, ≈ 37 ms Color under 30 busy workers.
  (Taken with the Magister at `tableAwareness` 1, before D-017.)
- **Mutation** (`npm run mutation`, 3 min 27 s; the last full run of the step — from now on
  periodically, D-018): the whole 96.9%, `engine` 96.8%, `sim` 97.2%. The first run of the step
  showed gaps, killed by tests in one pass: the close-out "only on the last turn" never tested
  against a box that would have won earlier; a lost match not on the last turn; ties at the
  close-out's two bounds; the upper bonus reachable exactly; the Color Yacht bonus in
  `totalAfter`; symmetric duel data again; `runDuels`'s boundary. Simplified: the close-out's
  alternatives (on the last turn one box is open — `[]`), and `Bot` no longer asks for opponents
  before reading the standings (with none, every standings function is neutral). **Left in the
  step's code**: messages (`args.ts` ×2) and equivalents — `stats.ts` ×2 more variance identities
  (`(x − s)(x + s)` in the duels' variance), as in 006.
- **Breaks** (copied aside, restored, `md5sum`; unit and integration, 408 tests):

  | Break | Failing tests | Typecheck |
  |---|---|---|
  | The deficit's sign flipped (`standings.ts`) | 4: the deficit; `Bot`'s λ_eff, not-before-the-last-turn, the miracle | pass |
  | `riskMax` ignored (`standings.ts`) | 1: the clamp | pass |
  | Duplicate shows live cards (`modes.ts`) | 2 `Match` unit tests — and, after T2 was strengthened, T2 for the Magister and Margo (Timmy reads no standings, rightly unaffected) | pass |
  | The close-out checks only the first opponent (`standings.ts`) | 1: the guaranteed win | pass |

- **Gate** (2026-11-20): `npm run verify` passes — unit 311, integration 97, e2e 12. Coverage:
  `engine/src/` 100%; `sim/src/` as in 006 (`cli`, `worker` boundaries).

## Notes for the next session

- (closed) Sub-step 6 — mutation, the four breaks, the close. The breaks script is in the session
  scratchpad (`breaks007/run.py`) and will be gone: the four are the deficit's sign flipped
  (`standings.ts`), `riskMax` ignored (`standings.ts`, `Math.min(params.riskMax, …)` → `0.5`),
  Duplicate showing live cards (`modes.ts`), the close-out checking only the first opponent
  (`standings.ts`). Each with the file copied aside, restored, `md5sum`. The Stryker report reader
  is gone too: the report is `<script>` JS — read line 337 of `reports/mutation/mutation.html`
  with `vm.runInNewContext`.
- Nothing is committed: 007 is all in the working tree.

## Deviations from the plan

- **Three test scenarios were wrong, caught before or by the first run, the code right each time**:
  an opponent card of 13 × 11 earns the upper bonus (178, not 143); a "checks every opponent" case
  where both opponents had the same maximum; a "cautious bot" case where the opponent was ahead (so
  λ rose to −0.3 and holding was right), then one where the bot's 0 won outright (the close-out,
  not caution, decided it).
- **`winningBoxes` with no opponent** returned every box (`Math.max()` of nothing is −∞) — found
  while writing it; now none, with a test.
- **The non-vacuity guard of T2 was redesigned**: "the person playing differently from round 1
  changes the bot's play" failed — this test person is so weak that from round 3 the Magister's
  λ_eff sits at its floor (−0.4) either way. A diagnostic showed the Magister with and without the
  standings play differently in the same match (4 seeds of 4); that is the guard now.
- **T2 was strengthened at the breaks**: "Duplicate shows live cards" reddened only `Match`'s unit
  tests — the end-to-end fairness test passed, its person (one roll, the first box) so weak the
  bot's risk sat at its floor whatever it saw. The person is now played by the Magister not reading
  the standings, round 7 aside, so the score stays close; the break reddens T2, and a guard checks
  that against this player Margo's play does follow the standings.
- **A duel test depended on its data**: "a half-width out of reach" asked for 0, which four equal
  duels reach; after the Magister's `tableAwareness` changed he won all four. Now −1.
- **The structural test of `BotView`** ("exactly these five fields") now lists six — `opponents`
  added by §8.7, on purpose.

## Blockers

None. (The dynamic risk's cost — answered by the user 2026-11-20, D-017: the standings are for a
livelier game, not a stronger bot; they stay; the Magister at `tableAwareness` 0.5.)
