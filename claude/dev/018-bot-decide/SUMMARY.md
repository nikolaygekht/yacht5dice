# 018-bot-decide — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`: unit 638, integration 248, e2e 78 + 22
skipped by design; the every-layer snapshot equal)  ·  **Commits:** the one commit named
`018-bot-decide`
**Capability advanced:** `BOT-CORE` — stays done; no decision changed. The second of D-043's steps
for the code review ([`016-modes/CODEX-REVIEW.md`](../016-modes/CODEX-REVIEW.md) D).

## What shipped

- **One choice rule.** `chooseOrForced(options, forcedAt, t, cutoffK, rng)` in `choose.ts`: a
  quirk's forced option with its regret from the best and no draw, or `choose`'s draw. The look-ahead
  and horizon 0 both call it.
- **`Bot.#decide` as its order.** The close-out, layer 3's quirk, the last roll, the risk, then
  horizon 0 or the look-ahead and the one choice — each a private method with its inputs as
  arguments; what a step settled travels in a `Turn` record, not in captured mutable variables; the
  explanation is a method of the `Turn`.
- **A regression snapshot with every layer on** (`test/support/everyLayer.ts`,
  `test/integration/bot/data/everyLayer.ts`): each profile against the Magister and against Timmy,
  two seeds, both modes — 56 matches, every field of every decision and the moods and totals, a
  64-bit digest a match. Written by the engine before the change; equal after it.

## Measurements

Break-the-code on the snapshot, each branch broken alone in the old code: red on 8 of 10 — the
close-out, a params quirk, a forced hold at horizon 0, a forced option kept in the look-ahead, a
forced regret, the last roll, the risk at a certain loss, the endgame T. The other two (a forced
box's stop and regret at horizon 0) cannot change a decision with the roster — its only box a quirk
forces at horizon 0 is Timmy's Chance, all five dice and the best box when it fires — and
`Bot.test.ts` covers both. A branch broken in the new code turns it red too. `sim dominance classic
--cap 100`: 0 dominated for every profile.

## Deviations from the design

- The digest is our own two FNV-1a passes, not SHA-256: the engine's tests have no Node API.

## Left for later

019 the match's turn, 020 the line-up (D-043).
