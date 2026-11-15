# 006-sim — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

`engine` and the new `sim`; `app` and `e2e` do not change. `sim/test/unit/`, `sim/test/integration/`
(D-009). Runs of thousands of matches are not tests — they are the step's deliverable, recorded.

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (`unit`, Node) | engine: `tablesFromData` (S2); 005's C2 against the faster `scoreNow` (S1). sim: `observe` on a scripted match (S3); `tally`, `estimate` (S4); `stats`, `combos` (S7) — numbers by hand | Each formula of §10.1–10.2 alone |
| 2 Integration (`integration`, Node) | `playMatch` plays a solo match legally in both modes; `runTables` with an in-process runner and loose targets stops by its rule and returns full tables; the worker pool with 1 and 3 workers equals the in-process runner bit for bit (S5); the generated module parses back to the same data | Sequencing, determinism across threads, the file round trip |
| 3 Fault injection | `runTables` at the cap stops and says the precision was not reached; the CLI refuses an unknown mode or command | What a normal run does not produce |
| 4 Acceptance | `sim tables classic`, `sim tables color`, `sim report`, `sim combos` — run once, results in `STATE.md` (S6, S7) | That the real tables exist and how precise they are |

Volume runs inside tests stay small (tens of matches): the S5 comparison and a `runTables` smoke.
Anything that plays many matches goes in a `*.matches.test.ts` (D-013).

**Expected values.** By hand from `GAME-DESIGN.md` §10.1–10.2: observations of a scripted match;
half-widths, the blend and the monotone fix on small tallies; report statistics on a handful of
match results. §12 values are measured, not asserted (`combos` is tested on a box with a known
answer: a Flush of one colour needs all five dice that colour — checked against an exact count for
one roll).

## Steps

Each sub-step starts from a failing test and ends with `typecheck`, `lint` and the fast tests green.

| # | Step | Verify by |
|---|---|---|
| 1 | **Faster `scoreNow`.** Face, colour and Yacht indexes in the dice space; `scoreNow` builds ≈ 400 rolls | C2 green unchanged; a Color decision and a Color match timed |
| 2 | **Tables as data.** `TableData`, `tablesFromData`; `PURPOSE.simulation`; engine exports | S2 green |
| 3 | **The workspace.** `sim` (package, tsconfig, Vitest projects, `typecheck`); `observe`, `tally`, `estimate` | S3, S4 green |
| 4 | **Playing and iterating.** `playMatch`, `MatchRunner` + `InProcessRunner`, `runTables` | integration green with loose targets |
| 5 | **Threads and the real run.** `WorkerPoolRunner`, the CLI `tables` and the writer; run Classic and Color | S5 green; S6 recorded; data modules in `engine/src/bot/data/` |
| 6 | **Reports and §12.** `stats`, `combos`, the CLI `report` and `combos`; run them | S7 green; reports and §12 values recorded; `GAME-DESIGN.md` §12 and the Color targets of §10.3 updated from the Magister's run |
| 7 | **Mutation, breaks, close.** StrykerJS on `sim/src/` entities and the changed engine files; the four breaks; `SUMMARY.md`, `BUILD-PLAN.md` §4, `claude/dev/README.md`, root `STATE.md` | survivors killed or explained; every break reddens its tests; `npm run verify` green |

## Gate

```
npm run verify
```

exits 0 with `sim`'s tests among those it runs; and `STATE.md` records the S6/S7 runs.

## Risks

| Risk | Cheapest early exposure |
|---|---|
| Worker threads cannot load TypeScript under the chosen runner | Spawn one worker that imports the engine in sub-step 3, before anything depends on it |
| The tables do not converge — the Magister's play and the tables chase each other | The stop rule caps at 5 iterations and the report shows each iteration's largest change; a non-converging table is a finding for `GAME-DESIGN.md`, not a reason to loosen the targets silently |
| A cell a decision needs is rare and stays near the rough estimate | The report lists the cells under the precision target with their visit share |
| Floating-point sums differ with the thread count | Results added in index order; S5 compares bit for bit |
