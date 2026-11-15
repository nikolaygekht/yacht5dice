# 005-bot-color — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`)  ·  **Commits:** the one commit named
`005-bot-color`
**Capability advanced:** `BOT-CORE` — status in `BUILD-PLAN.md` §4 updated to: the decision in
both modes at every horizon done; the standings are step 007.

## What shipped

All in `engine/src/bot/`, no UI:

- **`diceSpace.ts`** (new) — every multiset of up to five dice over a mode's faces (Classic 6;
  Color 18, value × colour), densely indexed: size, adding a die, a five-dice multiset's roll and
  sub-multisets, a roll's held dice. `spaceFor(mode)` built once (Color ≈ 80 ms, Classic < 1 ms);
  `buildSpace` uncached, for tests.
- **`expectation.ts`** (rewritten) — `holdOptions(space, dice, rollsLeft, e0, risk)`: exact `E_1`,
  `E_2` in both modes by adding one die at a time over the kept multisets, the second moment
  alongside for σ. Same contract as in 004.
- **`scoreNow.ts`** (new) — `E_0` for every five-dice multiset: the best value box by faces and
  the best colour box by colours, a Yacht valued directly (Joker, Color Yacht). Exact.
- **`Bot.ts`** — resolves its mode's space once; no longer refuses Color above horizon 0.
- **`outcomes.ts`** removed — the recursion needs no outcome list.
- Tests: the dice space (C1), `scoreNow` against the direct `max V` on every Color multiset (C2),
  Color `E_r` by hand, against the oracle and colour-blind (C3), the roster in Color matches (C5).
  `expectation_oracle.py color` — `E_1` by ordered outcomes, `E_2` by outcome multisets.

Written into the documents on the user's answers: `GAME-DESIGN.md` §8.4 (the exact computation,
both modes), §8.7, §8.10, §13 q.6 resolved; `DECISIONS.md` D-012 (exact `E_2`; measure in Node now,
the phone in `APP-MATCH`); `BUILD-PLAN.md` R2 narrowed to the phone's timing.

## Deviations from the design

- **C5 trimmed** to one Color match per profile, in Battle: a horizon-2 Color match takes ≈ 0.45 s,
  and until 007 the bot sees no opponent, so solo adds nothing.
- **The Color search was green on its first run** — it became mode-free in sub-step 2; the four
  breaks stand in for the red phase.
- **Mutation runs leave out the volume tests** (D-013, the user's decision during the close): the
  bots' whole matches and random play moved to `*.matches.test.ts`; `npm run mutation` runs the rest
  through `vitest.mutation.config.ts` — 2 min instead of 24, and 20 real timeouts instead of 210.
- **`.fill(-1)` dropped** from `diceSpace.ts` on the mutation report (cells never read); the
  zero-count skip in `#subsetsOf` was tried out and kept — without it the Color build doubles.

## What this step proved

- The dice space has the multisets it should (C(n + k − 1, k) per size), adding is
  order-independent, and a five-dice multiset's sub-multisets are exactly what its 32 masks hold (C1).
- The factorized `E_0` equals the direct best `V` over `legalBoxes` on **every** Color multiset, on
  cards with the Joker, a Color Yacht bonus, colour boxes written and `colorAwareness` 0.3 (C2).
- Color `E_1`, `E_2` match hand values (Red Flush: 35/3, σ = 35√2/3; 35 × 5/9) and an independent
  oracle to 1e-9, with λ = 0 and +0.4; with no colour box open, Color gives Classic's values (C3).
- Every 004 test of `E_r`, risk, horizon and decisions passes on the new search unchanged (C4).
- Every roster profile plays a whole Color match at its Color horizon legally; in Duplicate the
  Magister's Color play does not depend on the person; a horizon-2 Color match replays (C5).
- Time in Node (C6): a horizon-2 decision with every box open — Color 16 ms, Classic 1.1 ms (004:
  17 ms); a whole solo match — Color 0.43 s, Classic 13 ms (004: 185 ms).
- Each of the four planned breaks reddens the tests of its promise (`STATE.md`, Breaks).
  Mutation (`npm run mutation`): 96.5% overall, `bot/` 97.0%; 36 survivors, each explained — 20
  error messages, 16 equivalent in `bot/`.

## Deferred

- The decision's time in a browser and on a mid-range phone, in the bot's Web Worker — `APP-MATCH`
  (R2). The ≈ 80 ms Color space build can run there ahead of the match.
- Real tables (006), standings (007), randomness and character (008), calibration (009).

## For the next step

- One search for both modes: `holdOptions(spaceFor(mode), dice, rollsLeft, scoreNow(...), λ)`. A
  simulator (006) plays a Color match in ≈ 0.4 s at horizon 2 — thousands of matches are minutes,
  not seconds; Classic is ≈ 30× faster.
- `scoreNow` relies on §5: value boxes ignore colour, colour boxes ignore values. A new box that
  reads both would have to be valued directly, as a Yacht is.
