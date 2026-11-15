# 006-sim — state

Live during phase 6 only. Short, current, and deleted-by-replacement rather than appended to
forever. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and decisions to
[`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done (2026-11-15)
**Current sub-step:** — (closed; the record is `SUMMARY.md`)

## Done so far

- [x] design and plan (2026-11-15): tables by precision, not a fixed count (D-014, §10.1); a
  profile of the Color decision found `scoreNow`'s 26,334 roll arrays to be the cost; `tsx`
  installed (D-015) — a probe ran the engine in a worker thread under it
- [x] step 1 — faster `scoreNow`: face, colour and Yacht indexes in the dice space; C2 unchanged
- [x] step 2 — tables as data: `TableData`, `tablesFromData` (checks the shape where data enters),
  `PURPOSE.simulation`
- [x] step 3 — the workspace: `sim` (package, tsconfig, Vitest projects, `typecheck`, `@types/node`);
  `observe`, `tally`, `estimate`
- [x] step 4 — playing and iterating: `playMatch`, `MatchRunner` + `InProcessRunner`, `runTables`
- [x] step 5 — threads and the real run: `WorkerPoolRunner` + `worker.ts`, `args`, `cli`,
  `tablesModule`; S5 green (1 and 3 workers equal the in-process run bit for bit); both tables
  generated and shipped (`engine/src/bot/data/`), checked by S6
- [x] step 6 — reports and §12: `stats`, `combos`, `runReport`, the CLI's `report` and `combos`;
  §12 and §10.3's Color reference updated; the colour priors of `startingTables` set from §12's
  measurement and the Color tables recomputed
- [x] step 7 — mutation, breaks, `npm run verify`, the close

## Measurements

- **A horizon-2 Color decision, by part** (Node, every box open): `scoreNow` 11.7 ms — of which
  building a roll for each of the 26,334 multisets 8.4 ms; `holdOptions` two rolls left 4.2 ms, one
  roll left 0.2 ms.
- **After sub-step 1** (median, Node): `scoreNow` 2.2 ms (was 11.7); a horizon-2 Color decision
  **6.0 ms** (was 16), horizon 1 2.0 ms; a whole Color match h2 **108 ms** (was 429), h1 46 ms;
  Classic unchanged (decision 1.0 ms, match 14 ms). The Color space now builds in 108 ms (was 78:
  the face and colour indexes) — once per session.
- **The tables (S6)**, seed 2026, 30 workers, targets ±1 / ±0.05 at 95% for cells seen in 20%:

  | | iterations (matches) | Magister mean: starting → measured tables | time |
  |---|---|---|---|
  | Classic | 6,000 · 8,000 · 6,000 · 6,000 — settled at 4 | 235.6 → 242.8 → 246.0 → 243.0 | 54 s |
  | Color | 6,000 · 8,000 · 6,000 · 8,000 — settled at 4 | 313.5 → 330.8 → 333.3 → 333.2 | 594 s |

  Every often-visited cell reached its target in every iteration, 6,000–8,000 matches each — not
  50,000. The measured tables are worth +7 points a match in Classic and +20 in Color over the rough
  ones. Color ran ≈ 6× slower per match than one thread measures: 30 workers on 16 cores share them
  and the memory (each decision allocates arrays of 33,649) — acceptable for a one-off run.
  **Color recomputed** after §12 set the colour priors (Flush 0.10 → 0.174, Color Full House 0.30 →
  0.729): iterations 6,000 · 6,000 · 6,000 · 8,000 · 8,000, settled at 5, precise; the Magister
  305.6 (starting tables) → 330.0 → 333.2 → 333.2 → 331.8; 722 s. These are the shipped tables.
- **§12** (`sim combos`, 200,000 turns, naive hold): a Flush of one colour 17.4% ± 0.2% (exact
  (19/27)⁵ = 17.26%), Color Full House 72.9% ± 0.2%, Yacht 4.5% ± 0.1% (§12: 4.6%).
- **Reports** (`sim report`, measured tables, solo, until the mean is ±2 at 95%; decision times
  under 30 busy workers):

  | Classic | matches | mean ± 95% | σ | bonus | Yachts | zeros | p50 / p95 ms |
  |---|---|---|---|---|---|---|---|
  | Timmy | 2,000 | 169.2 ± 1.5 | 34 | 0.3% | 0.15 | 15.0% | 0.0 / 0.1 |
  | Mrs. Pemberton | 2,000 | 158.4 ± 1.4 | 33 | 17.8% | 0.003 | 25.5% | 1.9 / 4.6 |
  | Lenny | 3,000 | 229.6 ± 1.9 | 53 | 22.3% | 0.33 | 9.8% | 1.5 / 3.6 |
  | Iris | 3,000 | 236.0 ± 1.8 | 52 | 44.2% | 0.26 | 12.3% | 1.5 / 3.5 |
  | Frank | 4,000 | 243.5 ± 1.8 | 57 | 56.4% | 0.32 | 13.0% | 1.5 / 3.6 |
  | Margo | 4,000 | 243.6 ± 1.8 | 57 | 54.2% | 0.33 | 12.7% | 1.5 / 3.5 |
  | Magister | 4,000 | 243.6 ± 1.8 | 57 | 54.2% | 0.33 | 12.7% | 1.6 / 3.7 |

  Head-to-head (each over the one before): 39.9%, 92.9%, 57.6%, 54.4%, 49.6%, 50.0%. 41 s.

  | Color | matches | mean ± 95% | σ | bonus | Yachts | zeros | colour scored | p50 / p95 ms |
  |---|---|---|---|---|---|---|---|---|
  | Timmy | 2,000 | 215.2 ± 1.9 | 43 | 0.3% | 0.16 | 24.1% | 45.1% | 0.0 / 0.1 |
  | Mrs. Pemberton | 2,000 | 175.2 ± 1.6 | 36 | 20.3% | 0.006 | 38.8% | 17.2% | 7.0 / 11.0 |
  | Lenny | 5,000 | 321.0 ± 1.9 | 69 | 19.4% | 0.39 | 12.7% | 80.1% | 7.1 / 34.2 |
  | Iris | 5,000 | 324.8 ± 1.9 | 68 | 45.3% | 0.28 | 15.1% | 79.7% | 7.1 / 34.1 |
  | Frank | 5,000 | 305.5 ± 2.0 | 71 | 65.0% | 0.50 | 21.7% | 33.5% | 5.6 / 10.3 |
  | Margo | 5,000 | 332.2 ± 2.0 | 71 | 61.6% | 0.37 | 16.1% | 70.4% | 6.9 / 34.3 |
  | Magister | 5,000 | 333.0 ± 2.0 | 71 | 58.8% | 0.35 | 15.7% | 73.3% | 7.1 / 34.7 |

  Head-to-head: 22.7%, 98.8%, 53.1%, 37.0% (so Iris beats Frank in Color 63%), 67.2%, 50.1%. 487 s.
  For calibration (009): Mrs. Pemberton under Timmy in both modes (her Yachts ≈ 0, zeros 26–39%);
  Timmy above his Classic target (169 vs 140–160); Margo = the Magister until the standings (007);
  Frank over Iris in Classic 54% (target ≥ 60%), Iris over Frank in Color 63% (target met).

- **Mutation** (`npm run mutation`, `sim/src/` without its boundaries `cli`, `pool`, `worker`, plus
  the engine; 2 min 34 s): `sim` 97.0%, the whole 96.7%. The first run had `sim` at 84.7% with 78
  survivors — gaps in the tests: symmetric test data that a flipped comparison could not tell
  apart (a share of ½, a tie that cancelled out), boundaries (exactly the share, exactly the
  target, the last turn), the Color path of `runTables` and `runReport` never run, the mean and the
  progress of `runTables` never checked, the iteration cap never the thing that stopped a run. All
  killed by tests; one simplification (`stats.ts`'s colour share: 0 / 0 is NaN without a ternary).
  **The 15 left in `sim`** (and 1 without coverage, a message): 5 error *messages* (`args.ts`). 10
  equivalent: `combos.ts` the early stop when all five dice are kept (keeping all five rerolls
  nothing); `observe.ts` the per-match key `openUpper × 1024 + total` as `− total` or `/ 1024`
  (unique either way); `estimate.ts`, `tally.ts` ×2 loops one past the end (an undefined cell
  counts as nothing); `stats.ts` ×2 σ by `(x − m)(x + m)` (the same sum); `tablesModule.ts` the
  regex's `^` (no other `  reserve:`/`  upper:` in the text). In the engine, the new `bot/` code
  adds only equivalents of the kinds explained in 005 (`diceSpace.ts`'s initial arrays and loop
  bounds, the colour key built with `−=`, `scoreNow.ts`'s memo) and one message; 7 errors are
  `tablesFromData`'s shape checks mutated so a describe-level call fails while the file loads —
  caught.
- **Coverage:** `engine/src/` 100%. `sim/src/` 87%: `cli.ts` 0% and `worker.ts` 0% — boundaries,
  the CLI run by hand (S6, S7) and the worker in threads v8 does not see from the main process;
  `pool.ts` lines 70–71 (a worker's error) uncovered; `args.ts` one branch (`mode ?? ''` in a
  message).
- **Breaks** (each made with the file copied aside, restored and checked by `md5sum`; unit and all
  integration tests, 364):

  | Break | Failing tests | Typecheck |
  |---|---|---|
  | Reserve observed one turn off (`observe.ts`) | 1: S3's Reserve observations | pass |
  | The blend weight dropped, k = 0 (`estimate.ts`) | 8: every S4 estimate and `settled` test; the module round trip | pass |
  | Results in arrival order, not index order (`pool.ts`) | 1: the index-order test — the 1-vs-3-workers tables did not notice on batches this small, so the ordering test is what guards it | pass |
  | The stop rule blind to UpperTable (`tally.ts`) | 3: `unmet`'s tests | pass |

- **Gate** (2026-11-15): `npm run verify` passes — typecheck, lint, unit 280, integration 84, e2e 12.

## Notes for the next session

- `npm run sim -- tables <mode>` rewrites `engine/src/bot/data/<mode>.ts`; `report <mode>` and
  `combos` only print. Classic tables ≈ 1 min, Color ≈ 12 min, reports 41 s / 8 min on this PC.

## Deviations from the plan

- **The stop rule for iterations changed twice**, on the first Classic runs (`GAME-DESIGN.md`
  §10.1, D-014 updated): "no often-visited cell moved beyond its half-width" never held — with
  hundreds of cells some always do by noise, and the difference of two runs is √2 noisier than one;
  then "at most 5% beyond the combined interval √(h₁² + h₂²)" did not hold either — a diagnostic
  showed 44% of cells moving, for real, by 0.15–1 point (the Magister plays a little differently
  with each run's tables; the upper boxes' intervals are ±0.05–0.2). Now a cell counts as moved
  only beyond both the combined interval and the target precision; at most 5% may. Classic and
  Color both settle at iteration 4.
- **`observe`, `tally`, `estimate` were written before their tests had failed** (sub-step 3) — the
  red phase was skipped; the breaks of sub-step 7 stand in. Sub-steps 4–5 went red on stubs first.
- **`runTables` tests use batches of 5**, not 20: hundreds of matches would make them volume tests
  (D-013); with 5 matches the "often visited" share is 0.5 in the test, so every such cell has at
  least three observations and a finite half-width.

## Blockers

None.
