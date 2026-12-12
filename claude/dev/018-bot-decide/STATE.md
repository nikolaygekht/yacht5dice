# 018-bot-decide — state

Live during phase 6 only. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and
decisions to [`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** —

## Done so far

- [x] step 1 — `test/support/everyLayer.ts` and `data/everyLayer.ts`: 56 matches (7 profiles × the
  Magister and Timmy × 2 seeds × 2 modes), every decision in full, a 64-bit digest a match; written by the
  engine with `Bot.ts` as at 6be40c6. Break-the-code, each branch broken alone: red on the
  close-out, a params quirk, a forced hold at horizon 0, a forced option kept in the look-ahead, a
  forced regret in `pick`, the last roll, the risk at a certain loss, the endgame T. Green on two:
  a forced box's stop and its regret at horizon 0 — the roster's only box a quirk forces at horizon
  0 is Timmy's Chance, which takes all five dice and is the best box when it fires, so neither branch
  can change a decision there; `Bot.test.ts` covers both ("horizon 0, a forced box is scored at
  once, though its dice are not all five": regret 2)
- [x] step 2 — `chooseOrForced` in `choose.ts` (layer 1 red first); `pick` and horizon 0 call it;
  the snapshot and `riskZero` equal
- [x] step 3 — `#decide` as the sequence, with `#closeOut`, `#drawQuirk`, `#risk`, `#horizonZero`,
  `#lookAhead`, `#pick`, `#forcedAt`, `#same`, `#explain` and a `Turn` record of what each step
  settled; the snapshot and `riskZero` equal; a branch broken in the new code turns the snapshot red
- [x] step 4 — `npm run verify` green (unit 638, integration 248, e2e 78 + 22 skipped by design; the
  cross-engine replay and the worker in Chromium and WebKit); `sim dominance classic --cap 100`:
  0 dominated for every profile

## Deviations from the plan

- **The digest is our own** (two FNV-1a passes), not SHA-256: the engine's tests have no Node API
  (`types: []`). The fixture was written again with `Bot.ts` as at HEAD, before the refactor.
- **The snapshot is a digest a match**, not every line: every field of every decision would be about
  a megabyte in the repository. A moved decision names its match; the old lines are regenerated from
  the commit before the refactor to find it.
