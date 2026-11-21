# 009-calibration — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`; `sim check` in both modes)  ·
**Commits:** the one commit named `009-calibration`
**Capability advanced:** `SIM` — status in `BUILD-PLAN.md` §4 updated to: done — the simulator,
the measured tables, the reports and the calibration of the seven profiles (`sim check`).

## What shipped

- **Tiers** (D-020). `Tier = 'basic' | 'strong' | 'top'`, `Profile.tier` per mode: Classic — basic
  Timmy, Mrs. Pemberton, Lenny, Iris; strong Frank, Margo. Color — basic Timmy, Mrs. Pemberton,
  Frank, Lenny; strong Iris, Margo. The Magister on top in both. `checkProfile`: both modes' ranges,
  and `cutoffK × T ≤ GROSS_REGRET` (10) for strong and top — §10.3's "no gross errors" by
  construction.
- **`npm run sim -- check <mode>`** (`runCheck.ts`): §10.3 as verdicts — each profile solo (±2
  points); every strong against every basic (≥ 60%) and the top against every strong (the interval
  above 50%), each pair until its interval clears the threshold or to ±1% (`runDuels`' new
  threshold); the top's cost of randomness, paired against his calm self on the same seeds (`paired`
  in `stats.ts`, ≤ 3 points); the styles at home (D-021); decision time against §8.10's 100 ms.
  `solo` came out of `runReport`; `calm(profile)` out of `runTables` (named apart, calm in both
  modes).
- **The calibrated roster** (`GAME-DESIGN.md` §9.1, §9.2): Mrs. Pemberton `impatience` 0, T 0.8,
  every upper box 1.6; Lenny `reserveW` 0, Yacht 3.5, Aces and Twos 0.3, Chance 0.4, T 4, quirks
  p 1 / 0.9; Iris T 2 in Classic; Frank T 0.7 in Classic; Margo T 0.6; the Magister T 0.3. The
  Magister's tables untouched (his calm play is the same).
- Tests K1–K6: the tiers and the bound on the roster; `runDuels`' threshold; paired differences;
  `runCheck`'s verdicts on a fake runner; Full House = 30 in whole matches. And a mutation pass over
  008's and 009's code (`STATE.md`).

Written into the documents: `GAME-DESIGN.md` §9 (tiers, not levels), §9.1, §9.2 (calibrated),
§10.3 (tiers, the points they mean, styles at home, no gross errors by construction); `DECISIONS.md`
D-020, D-021.

## Deviations from the design

- **§10.3's ladder was infeasible as written** — seven levels at ≥ 60% each need ≈ 20 points a
  step; its own targets put three profiles within 20. The user re-framed it: three tiers per mode
  (D-020).
- **Lenny's style measures changed** (D-021): raw σ grows with the mean, so the strong tie a
  basic gambler; Timmy zeros from ignorance. Spread as σ / mean, zeros against all but Timmy.
- **Chasing Yachts makes Lenny stronger in Color** (a Color Yacht pays +200) — kept basic by
  greed (`reserveW` 0), blur (T 4) and his quirks, not by weaker chasing.
- Mutation found 008's quirks never met through `Bot` at horizons 0 and 1 — tested now.

## What this step proved

- `sim check classic` (13 criteria) and `sim check color` (15) pass: every strong bot beats every
  basic one in ≥ 60% of duels (Classic 62–90%, Color 69–92%); the Magister beats every strong one
  beyond the noise (Margo 53.9% / 54.5%); randomness costs him 2.0 / 2.2 points; Mrs. Pemberton
  makes the bonus most often but him (60.2%); Lenny has the most Yachts (0.407), zeros but Timmy's
  (29.4%) and spread for his mean (0.283); decision p95 ≤ 38 ms in Node under 30 workers.
- Means: Classic — Timmy 157, Mrs. Pemberton 208, Lenny 183, Iris 204 | Frank 230, Margo 235 | the
  Magister 240. Color — Timmy 208, Mrs. Pemberton 251, Lenny 245, Frank 251 | Iris 285, Margo 322 |
  the Magister 332.
- Every simulated match legal (≈ 160,000 in the final checks); Full House = 30 needs no code.

## Deferred

- Whether the bots are too weak for a person, and difficulty levels — playtesting, once there are
  screens (`STATE.md`).
- Decision time in a browser and on a phone — `APP-MATCH` (§8.10).
- Layer 4 (tilt, complacency) — after playtesting (§13 q.5).

## For the next step

- The bots' mechanics are done (D-011): next is `APP-MATCH` and the rest of `APP-SHELL`.
- Thinnest margins: Lenny's zeros (29.4% against Mrs. Pemberton's 28.5%, Color) and Frank over
  Mrs. Pemberton (62.2% ± 1.7%, Classic). Change either profile — re-run both checks (Classic ≈ 3
  minutes, Color ≈ 40).
