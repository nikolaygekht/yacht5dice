# 017-sim-guards — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | `args`: `--cap 0` and `1`, `--batch 0`, `--workers 0`, `--turns 0` refused with the flag named; `--seed 0` taken. `stats`: one observation — the half-width infinite in `profileStats`, `winShare`, `paired`; a rules config with Yacht 60 and a bonus of 80 counts a card with one Yacht and one bonus as 2 | the rules without a runner |
| 2 Component (Node) | `runTables` with `--cap 0` / `--batch 0` options and with a runner that returns no match: rejects, and nothing reaches the writer. `runDuels` and `solo` with batch 1, cap 3: the second batch runs, the result imprecise at one. A scripted duel runner with only `duels`. `playMatch` without `observe`: `observations` null, scores and decisions as with it. `runCheck` unchanged by keeping only the top's totals (its tests). The tables at 1 and 3 workers equal (S5, as before) | the controllers' loops |
| 3 Fault injection (Node) | `replaceFile` in a temporary folder: a write that throws, a read-back that differs, a rename that throws — the old file byte for byte, no sibling left; a good write replaces it. `new WorkerPoolRunner(0)` throws. The CLI with `--workers 0` exits 1 | what a normal run does not produce |

**Expected values.** The Yacht count from the alternative config by hand: one Yacht box at 60 is
one, one bonus of 80 is one more — 2. The rest are invariants (an empty run refused, a file
unchanged, the same tables at any thread count).

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The arguments and the pool.** `args.ts` minimums; `WorkerPoolRunner` refuses fewer than one worker; the CLI's exit status | layers 1 and 3 for #7, red first |
| 2 | **One observation is not precise.** `stats.ts`: the half-width infinite below two; Yachts by the rules | layer 1 for #6 and C, red first; layer 2's one-item batches |
| 3 | **No table from nothing.** `runTables` refuses an empty iteration; `replaceFile`; the CLI writes through it | layers 2–3 for #1, red first |
| 4 | **Narrow runners.** `Pick<MatchRunner, …>` in `runTables`, `runDuels`, `solo`; the scripted duel runner without its dummy | `npm run typecheck`; sim tests green |
| 5 | **Observations only for the tables.** `Job.observe`; `runCheck` keeps only the top's totals. Measured before and after: bytes a match (`v8.serialize`), and a fixed solo job's time and peak memory | S5 green; the numbers in `STATE.md` |
| 6 | **Close.** `npm run verify`; `SUMMARY.md`, `claude/dev/README.md`, `BUILD-PLAN.md` §4 | the gate |

## Gate

`npm run verify`.

## Risks

- **A run changes.** Nothing here may change a match, a table or a verdict. S5 (the tables equal at
  any thread count) and the sim's regression tests stay green; `observe` false must give the same
  scores and decisions as true (layer 2).
- **The real tables overwritten while testing #1.** Only in memory or in a temporary folder; never
  `npm run sim -- tables` with a small cap.
