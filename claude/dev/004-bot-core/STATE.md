# 004-bot-core — state

Live during phase 6 only. Short, current, and deleted-by-replacement rather than appended to
forever. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and decisions to
[`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done (2026-11-15)
**Current sub-step:** — (closed; the record is `SUMMARY.md`)

## Done so far

- [x] step 1 — `CardView` (scoring reads cards through it), profile, roster, starting tables, `BotView`
- [x] step 2 — `V(b, d)`
- [x] step 3 — outcomes, the Python oracle (`test/unit/bot/expectation_oracle.py`), the search;
  it matched the oracle on the first run
- [x] step 4 — naive hold, `Decision`, `Bot`
- [x] step 5 — `BotTurnController`, rule code `notBot`, engine exports
- [x] step 6 — mutation (survivors 72 → 14 in `bot/`, below), the four breaks (below), `npm run
  verify`, the close (2026-11-15)

## Measurements

- **Tests:** 282 unit + integration (engine and app), all green; coverage of
  `engine/src/` 100% after removing fallback branches that could never run (multisets now travel
  as one number, `outcomes.ts` `encode` / `decode`; the starting tables are a full `Record`).
- **Mutation**, `bot/` (first run 88.4%, 72 survivors). Killed by new tests: `roster.ts` 31 — the
  test now holds the whole §9.1 table and §9's home modes, not a sample; `naiveHold.ts` 10 — Blue
  Flush had no test, and `mostFrequent` none with the higher face first or a higher single die;
  `Bot.ts` 2 — `stopValue` reached exactly, the horizon-0 hold's whole `Decision`; `outcomes.ts` 4
  — a coverage artefact: `outcomes(k)` caches per module, so `perTest` coverage credited
  `enumerate` to the first test of a file only, and Stryker never ran the probability tests against
  those mutants; `enumerate` is exported and the B2 tests call it; `tables.ts` 1 — `pBonus` with
  the threshold reached exactly; `BotTurnController.ts` 1 — the kind of a `rolled` step.
  Removed by simpler code (equivalent mutants, as in 002 and 003): `Bot.ts` 8 — the option sort's
  `a.mask - b.mask` repeated the order `holdOptions` already gives; now "score now" goes first and
  a stable sort on value keeps the rest; `naiveHold.ts` 2 — a ternary whose two branches agreed.
  Found on the way: `expectation.ts:60` survived the rerun — values below zero (the reserve above
  the score) let a phantom subset worth 0 win; a test now has E_0 = −5 everywhere.
  **The 14 left:** 5 error *messages* emptied (`Bot.ts` 2, `BotTurnController.ts`, `BotView.ts`,
  `profile.ts`), as in 002/003. 9 equivalent: `expectation.ts:23` (`mask <= 32` — mask 32 holds
  nothing, the multiset of mask 0, skipped); `expectation.ts:87` ×2 (`(v − μ)(v + μ)` sums to
  E[v²] − μ², the same variance up to rounding); `expectation.ts:100` (`>=` — with λ = 0 equal u
  means equal μ; with λ ≠ 0 it needs an exact tie of μ + λσ at different μ); `naiveHold.ts:54`
  (`v >= best` — `v === best` returns the same value); `naiveHold.ts:61` (`> 3` — a triple taken
  as a pair holds the same dice); `naiveHold.ts:70` (`best`'s first value — five dice always make
  a run of 1); `outcomes.ts:59` (`new Array()` — `fill` sets every face before a leaf reads it);
  `profile.ts:62` (the `null` guard — `null >= 0` is true in JavaScript, so `inRange` passes too).
  **Full run** (9 min 28 s): 96.9% overall — 911 killed, 39 timeouts, 30 survived (the 14 above
  and the 16 messages from 002/003), 1 runtime error (`expectation.ts:50` `i >= c` — an endless
  loop that crashes the runner: caught, not counted as killed); `bot/` 97.7%.
- **Breaks** (each made with the file copied aside, restored and checked by `md5sum`; unit and engine
  integration tests, 281):

  | Break | Failing tests | Typecheck |
  |---|---|---|
  | The reserve's sign flipped (`value.ts`) | 10 B1 `V` cases (every one with a reserve or a bonus effect); B10 | pass |
  | σ ignored (`expectation.ts`, σ = 0) | 2 B4 `Bot` (λ = ±0.5); B3 by hand (σ = 50·√5/6); the 3 oracle positions | pass |
  | The Joker forgotten — every empty box instead of `legalBoxes` (`Bot.ts`) | both Joker tests of `Bot`; B10 | pass |
  | The hold ignored — every mask a full reroll (`expectation.ts`) | 6 `Bot` (B4 λ = 0 and +0.5, B5 both horizons, B6 impatience, Joker in the search); 3 B3 by hand; 3 oracle positions; B10 | pass |

- **Gate** (2026-11-15): typecheck, lint, unit (224), integration (58), coverage (`engine/src/`
  100%) pass. e2e passed on port 5174 only: Windows reserved 4114–4213 (Hyper-V / WinNAT, `netsh
  interface ipv4 show excludedportrange protocol=tcp`), so the preview on the configured 4173
  fails with `EACCES` — a machine fact, not the code's; the config was restored after the run.
- **Time** (Node, this machine): a horizon-2 decision with every box open ≈ 17 ms median (budget
  100 ms, §8.10); a whole Classic match — horizon 2 ≈ 185 ms, horizon 1 ≈ 15 ms, horizon 0 < 1 ms.
- **Strength with the rough tables**, Classic solo, mean over seeds:

  | | mean | σ |
  |---|---|---|
  | Magister h0 / h1 / h2 (100 seeds) | 220 / 236 / 229 | 59 / 55 / 60 |
  | Timmy, Mrs. Pemberton, Lenny, Iris (100 seeds) | 165, 155, 231, 240 | 29, 31, 54, 46 |
  | Frank, Margo, Magister (100 seeds) | 231, 229, 229 | 58, 60, 60 |

  Horizon 2 against 1 over **1,000 seeds**: Magister −3.2 ± 1.9 (no better); with V = the score
  (reserveW 0, bonusW 0) +4.5 ± 1.5 — so the search is right, and the rough tables mislead it.
  Mrs. Pemberton far under her §10.3 target — calibration's (009), with the real tables (006).

## Notes for the next session

- Whole-match bot tests carry a 60 s timeout: under StrykerJS's instrumentation 50 matches take
  more than Vitest's default 5 s.
- Rerun the oracle with `PYTHONIOENCODING=utf-8` on Windows.
- An interrupted Stryker run leaves sandboxes in `.stryker-tmp/`, and `npm run lint` then fails on
  them (237 parsing errors, "multiple candidate TSConfigRootDirs"). Delete the folder; it is
  Stryker's own temporary directory, ignored by git.
- The Stryker report is `<script>` JS, not JSON (strings are split with `+`): read it with
  `vm.runInNewContext`, not `JSON.parse`.

## Deviations from the plan

- **B10 changed** (design updated): "horizon 2 > 1 > 0 over 200 seeds" does not hold with the rough
  tables — measured above. `verify` now asserts the robust part (the Magister at horizon 1 beats
  Timmy over 50 seeds); the horizons' order is calibration's (D-011, step 009).
- **Code changed in sub-step 6** on the mutation report: `outcomes.ts` exports `enumerate` (the
  uncached computation, for its tests); `Bot.ts` orders the options without a mask tie-break;
  `naiveHold.ts` `threePlusTwo` lost a redundant ternary. Behaviour is unchanged — every earlier
  test passes as it was.
- **Joker tests for the bot added** in sub-step 6: no Bot test had a Joker position, so the planned
  break "Joker forgotten" could have passed unnoticed.
- `GAME-DESIGN.md` gaps filled on the user's answers: risk inside `E_2` is μ (§8.4, revisit in
  calibration, §13 q.10); `impatience` at horizon 0 (§8.5, proposal).
- Tests of `BotTurnController` were first red on the stub's exception (an inert stub would loop
  forever), as in step 003; the breaks stand in.

## Blockers

None.
