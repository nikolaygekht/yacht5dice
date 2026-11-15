# 006-sim — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`; the S6/S7 runs recorded in `STATE.md`)
·  **Commits:** the one commit named `006-sim`
**Capability advanced:** `SIM` — status in `BUILD-PLAN.md` §4 updated to: simulator, measured tables,
reports and §12 done; calibration is step 009.

## What shipped

- **`sim`**, a new workspace run under `tsx` (D-015): `npm run sim -- tables <mode>` computes a
  mode's `Reserve` and `UpperTable` by the Magister's matches and writes them into the engine;
  `report <mode>` reports every profile (§10.2); `combos` measures §12's chances. Matches run on
  every core but two (`WorkerPoolRunner`), each match seeded by its index, results added in index
  order — the same tables whatever the thread count.
- Entities: `observe` (what a match tells the tables), `tally` (counts, sums, 95% half-widths),
  `estimate` (the blend with the rough estimate, monotone `UpperTable`, `settled`), `stats`,
  `combos`, `args`, `tablesModule`. Controllers: `playMatch`, `runTables`, `runReport`. Boundaries:
  `runner`, `pool`, `worker`, `cli`.
- **Engine:** the measured tables `bot/data/classic.ts` and `color.ts` (exported as `classicTables`,
  `colorTables`), `tablesFromData` (checks the data's shape where it enters), `PURPOSE.simulation`,
  `contributing` exported; `scoreNow` builds ≈ 400 rolls, not 26,334 — a Color decision 16 → 6 ms,
  a Color match 0.43 → 0.11 s; the colour boxes' rough priors from §12's measurement.
- Tests: 26 unit and 18 integration in `sim`, the engine's S2 and S6.

Written into the documents: `GAME-DESIGN.md` §10.1 (what is measured, rare cells, the count from
the precision, the stop rule), §10.3 (the Magister's reference in both modes), §12 (a Flush of one
colour 17.4%, Color Full House 72.9%); D-014 (the precision decides the count), D-015 (`tsx`);
`CLAUDE.md` (the stack, the `sim` command).

## Deviations from the design

- **The iteration stop rule changed twice on the first runs**: "no often-visited cell beyond its
  own half-width" never holds with hundreds of cells; "at most 5% beyond the combined interval"
  failed too — the upper boxes really move by fifths of a point between iterations. Now a cell
  counts only beyond both the combined interval and the target precision, at most 5% (§10.1).
- **The colour priors changed and the Color tables were recomputed** once §12's measurement showed
  the rough ones far off (Flush 0.10 → 0.174, Color Full House 0.30 → 0.729).
- **`report` got its progress line** after a long silent Color run.
- **`observe`, `tally`, `estimate` skipped the red phase** (written before their tests had failed);
  the breaks stand in.

## What this step proved

- Each formula of §10.1–10.2 gives hand-worked values: observations of a scripted match, half-widths,
  the blend, the monotone fix, `settled` (including the share filter and the target), the report's
  statistics, the head-to-head (S3, S4, S7).
- The worker pool with 1 and with 3 threads gives the in-process tables bit for bit; results come
  back in index order (S5).
- **The real tables (S6)**, seed 2026: Classic in 4 iterations of 6,000–8,000 matches (54 s), Color
  in 5 iterations of 6,000–8,000 (722 s) — every often-visited cell within ±1 point / ±0.05, far
  under the old fixed 50,000. With them the Magister averages 243.6 ± 1.8 in Classic (starting
  tables: 235.6) and 333 ± 2 in Color (starting: 305.6).
- §12: a Flush of one colour 17.4% ± 0.2% against the exact 17.26%; Yacht 4.5% against §12's 4.6%.
- Reports for both modes (`STATE.md`): Iris beats Frank in Color 63% (§10.3's ≥ 60% met); Frank
  beats Iris in Classic 54% (not yet); Mrs. Pemberton below Timmy in both modes; Margo equals the
  Magister until 007.
- Mutation: `sim` 97.0%, the 15 survivors explained (5 messages, 10 equivalent). Each planned break
  reddens the tests of its promise.

## Deferred

- Calibrating the profiles to §10.3 — 009 (Mrs. Pemberton, Timmy's Classic level, Frank vs Iris).
- Tables recomputed when the Magister's play changes: standings (007), randomness (008).
- The tables in the app's bot worker, and timing on a phone — `APP-MATCH`.

## For the next step

- `npm run sim -- tables <mode>` after any change to how the Magister plays; `report` to see where
  the profiles stand. Both read `engine/src/bot/data/`.
- Head-to-head is two solo matches compared until 007 gives the bot the standings; then `sim` needs
  real two-bot matches — `playMatch` is solo today.
