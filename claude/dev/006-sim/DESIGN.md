# 006-sim — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

A simulator — the `sim` workspace, a Node command line — that plays the Magister's matches on every
core and computes the real `Reserve` and `UpperTable` for Classic and Color by `GAME-DESIGN.md`
§10.1: as many matches as the stated precision needs, iterated until the tables stop changing. The
tables ship as data in `engine`, and the simulator reports each profile's play (§10.2). We know it
works when its parts give hand-worked values, the same seed gives the same tables whatever the
number of threads, and a real run produces both tables with the precision reached recorded — under
`npm run verify`, plus the recorded run.

**Capability:** `SIM` (`BUILD-PLAN.md` §4) — the first part; calibration is 009.  ·  **Governing
sections:** `GAME-DESIGN.md` §8.3, §10.1, §10.2, §12.

## Not in this step

| Deferred | To |
|---|---|
| Calibrating the seven profiles to §10.3 (levels, styles, specialization) | 009-calibration |
| Profile vs profile *with* interaction (the bot reading the standings) | 007-bot-table — until then a head-to-head is two solo matches compared |
| Randomness layers in the reports (`T`, mood) | 008-bot-character |
| Which tables the app's bots read, and loading them in the worker | `APP-MATCH` |

## The numbers this step works from

- **Precision, not a fixed count** (§10.1, D-014): batches of matches until every cell visited by
  at least one match in five is within ±1 point (`Reserve`) or ±0.05 (`UpperTable`) at 95%, cap
  50,000; rare cells blend with the rough estimate, `k = 20`; iterations until the change is within
  the half-widths, at most 5.
- **Time** (measured, step 005 and this design): a horizon-2 Color decision is 16 ms, of which
  `scoreNow` 11.7 ms — and 8.4 ms of that only builds 26,334 roll arrays; the search itself is
  4.2 ms (two rolls) and 0.2 ms (one). So the one speed-up is `scoreNow` without those arrays:
  ≈ 5 ms a decision, ≈ 0.1 s a Color match. On this PC's 32 threads, ≈ 10,000 Color matches take
  under a minute; Classic is ≈ 30× cheaper.

## Modules

### `engine` (changed)

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `bot/diceSpace.ts` | Entity (rule) | Also, for each five-dice multiset: the index of its faces alone, of its colours alone, and whether it is a Yacht | built once with the space |
| `bot/scoreNow.ts` | Entity (rule) | As in 005; builds a roll only for the first multiset of each face set and colour set, and for Yachts — ≈ 400 rolls, not 26,334 | C2 (005) guards it unchanged |
| `bot/tables.ts` | Entity (rule) | Also `tablesFromData(data)`: a `BotTables` over measured data — `Reserve[b][n]` by box and turns left, `UpperTable[mask][total]`, the total capped at the threshold | `TableData` is plain numbers, JSON-safe |
| `bot/data/classic.ts`, `color.ts` (new) | Entity (data) | The measured tables, written by the simulator, with the run's provenance in a header comment | generated; not edited by hand |
| `random/rng.ts` | Entity (rule) | `PURPOSE.simulation` — each simulated match's seed is `deriveSeed(runSeed, PURPOSE.simulation, matchIndex)` | |

### `sim` (new workspace)

| Module | Role | Responsibility |
|---|---|---|
| `sim/src/observe.ts` | Entity (rule) | From the snapshots taken after each turn and the final card: the match's `Reserve` and `UpperTable` observations (§10.1, "what is measured") |
| `sim/src/tally.ts` | Entity (thing) | Counts, sums and sums of squares per cell; adds a match's observations; the 95% half-width of a cell; which cells are "often visited" |
| `sim/src/estimate.ts` | Entity (rule) | A tally and the rough estimate → `TableData`: the blend `(Σ + k·p₀)/(n + k)`, `UpperTable` made non-decreasing in the total; whether two tables differ by more than the half-widths |
| `sim/src/stats.ts` | Entity (rule) | Per-profile report from per-match results (§10.2): mean and σ with their half-width, upper bonus and Yacht frequency, share of zeros, colour-box use, decision time p50/p95; head-to-head from two profiles' matches on the same seeds |
| `sim/src/combos.ts` | Entity (rule) | §12's one-turn chance of making a box, playing only for it with the naive hold (004) — for a Flush of one colour and Color Full House |
| `sim/src/playMatch.ts` | Controller | **Play one solo match** of a profile with given tables and seed, through `Match` and `BotTurnController`; return the snapshots, the final card and the decision times (clock injected) |
| `sim/src/runTables.ts` | Controller | **Compute a mode's tables**: batches of matches through a `MatchRunner` until the precision is reached or the cap; iterate until the change is within the half-widths |
| `sim/src/runner.ts` | Boundary | `MatchRunner`: play match indexes `from…to` and return their results **in index order**. `InProcessRunner` (tests) and `WorkerPoolRunner` (`worker_threads`, one worker per core) |
| `sim/src/cli.ts` | Boundary | `sim tables <mode>`, `sim report <mode>`, `sim combos`: arguments, the clock, writing `engine/src/bot/data/*.ts` and the report |

## Public surface

`engine/src/index.ts` adds `tablesFromData`, `type TableData`, the two data tables and
`PURPOSE.simulation`. `sim` exports nothing — it is a tool.

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| where matches run | `MatchRunner` | `InProcessRunner` — the same `playMatch`, in this thread | `runTables` and the reports, with tiny precision targets; the pool against it, result for result |
| the clock | `now(): number` | a counter | decision times in `stats` |
| the files | the CLI's writer | — (the CLI is a thin boundary; `tables` returns `TableData`, the writer serializes) | the generated module parses back to the same `TableData` |

## Decisions

- **Determinism whatever the thread count.** A match's seed comes from its index; results come back
  in index order and are added in that order, so floating-point sums do not depend on which worker
  played what. A test runs the pool with 1 and with 3 workers and compares the tables bit for bit.
- **Tables as a generated TypeScript module**, not JSON: no loader, typed, the same import in the
  browser, the worker and Node; the header names the run (seed, matches, iterations, half-widths).
- **Head-to-head from solo matches** until 007: the bot sees no opponent yet, so a 1-on-1 match is
  two independent solo matches — compared on the same seeds.
- **The Magister plays with the tables of the previous iteration**, starting from
  `startingTables`; the rough estimate stays as the prior of the blend.

## Acceptance

| # | Promise | Proved by |
|---|---|---|
| S1 | The faster `scoreNow` is the same `scoreNow` | 005's C2 on every multiset, unchanged; a Color decision timed (target ≈ 5 ms in Node) |
| S2 | `tablesFromData` | lookups by hand; `pBonus` 1 at the threshold and above; reserve 0 at `turnsLeft = 1` |
| S3 | Observations | a scripted match worked by hand: each open box after each turn with its final score; each upper state with whether the bonus was made |
| S4 | Tally and estimate | half-width, blend, monotone fix and the stop rule on numbers worked by hand |
| S5 | Determinism | the same run seed gives the same tables; the worker pool with 1 and 3 workers equals the in-process runner bit for bit |
| S6 | The tables | `sim tables classic` and `sim tables color` run to their stop rule; the matches, iterations and half-widths reached recorded in `STATE.md`; the data modules committed; the Magister's mean with the starting tables and with the real ones, measured |
| S7 | Reports and §12 | `stats` and `combos` on small inputs worked by hand; a report per profile for each mode and the two §12 values recorded (§12 updated) |

Breaks before close: an observation taken before the turn's box is written (`observe.ts`); the
blend's weight dropped, `k = 0` (`estimate.ts`); results added in arrival order instead of index
order (`runner.ts`); a stop rule that ignores `UpperTable` (`runTables.ts`).

## Open questions

None. The one this design opened — how `sim` runs TypeScript — the user answered: `tsx` (D-015);
a probe ran the engine in a worker thread under it.
