# 009-calibration — state

Live during phase 6 only. Short, current, and deleted-by-replacement rather than appended to
forever. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and decisions to
[`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** closed — see [`SUMMARY.md`](SUMMARY.md)
**Current sub-step:** none

## Done so far

- [x] design and plan (2026-11-20): the user's answer in D-020 — three tiers per mode (basic,
  strong, the Magister); strong over basic ≥ 60%, the Magister over strong beyond the noise; the
  characters are not levels. A probe: Mrs. Pemberton's `impatience` 3 with `risk` −0.4 is what sinks
  her (158 → 218 at `impatience` 0). The probe script is `sim/probe/zina.ts` (deleted at close)
- [x] step 1 — tiers: `Tier`, `Profile.tier` per mode, the roster's tiers (K1); `checkProfile` —
  both modes' ranges and `cutoffK × T ≤ GROSS_REGRET` (10) for strong and top (K2); `GAME-DESIGN.md`
  §9 (tier columns) and §10.3 (tiers, the points they mean, styles at home, no gross errors) per D-020
- [x] step 2 — the check: `runDuels` stops once the interval clears a threshold (K3); `paired` (K4);
  `runCheck` and `npm run sim -- check <mode>` (K5); `solo` out of `runReport`; `calm(profile)` out of
  `runTables` (named apart, calm in both modes). The first check of today's roster (Measurements)
- [x] step 3 — Classic: probes (`sim/probe/probe.ts` with `variants.ts`, deleted at close), then
  the roster — Mrs. Pemberton `impatience` 3 → 0, T 2 → 0.8, every upper box weight 1.6 (base);
  Iris T 2 (Classic); Frank T 0.7 (Classic); Margo T 0.8 → 0.6; the Magister T 0.5 → 0.3 (base).
  `sim check classic`: every criterion passes
- [x] step 4 — Color: the styles judged per D-021 (σ / mean; zeros but Timmy's) in `runCheck`;
  Lenny (base) `reserveW` 0, Yacht 3.5, Aces and Twos 0.3, Chance 0.4, T 4, quirks p 1 / 0.9.
  `sim check color` and `sim check classic`: every criterion passes
- [x] step 5 — configurability (K6): Full House = 30 — the starting tables value it more; every
  profile with every layer on plays a legal match against the Magister in both modes, a Full House
  scoring 30
- [x] step 6 — close: `GAME-DESIGN.md` §9.1, §9.2 to the calibrated values (and Mrs. Pemberton's
  ~190 → ~210); the probes deleted; four breaks, each reddens its tests; mutation in one pass;
  `npm run verify` passes (unit 386, integration 122, e2e 14 + 2 skipped)

## Measurements

- **`sim check classic` on the roster as 008 left it** (110 s, 39,500 matches): 4 of 13 fail —
  Frank over Iris 56.2% ± 3.1% and Margo over Iris 58.4% ± 1.4% (below 60%); the Magister's
  randomness costs 4.5 ± 1.4 points (over 3); Mrs. Pemberton's bonus 14.1% (Margo 47.0%). Every
  other strong–basic pair 68–89%; the Magister over Frank and Margo 55.7% and 56.3% (beyond the
  noise). Note: the paired cost is barely tighter than unpaired — the randomness parts the two
  matches within a few turns — so it took 7,000 matches to clear 3.
- **`sim check color`, the same roster** (1,199 s, 40,500 matches): 4 of 15 fail — the Magister's
  randomness costs 6.4 ± 2.1 points; Lenny's style: Yachts 0.226 a match (the Magister 0.326),
  zeros 23.0% (Mrs. Pemberton 36.0%), σ 62.4 (the Magister 69.5). The tiers stand: Iris over Lenny
  61.3% ± 1.3% (the closest), every other strong–basic pair 69–96%; the Magister over Iris 71.1%,
  over Margo 54.2% ± 3.1%. Decision p95 at most 50 ms (the Magister).
- **Classic probes** (3,000 matches each, every layer on; the Magister's cost paired over 30,000):
  - Mrs. Pemberton: `impatience` 0 alone 179.8 (bonus 30%) — her T 2 cost ≈ 38 points; T 0.5 → 205.6
    (51%), T 1 → 195.8 (44%); every upper weight 1.3–1.6 lifts the bonus to 60–64% for ≈ 6 points;
    chosen T 0.8 with 1.6: 206.8, 59.7%.
  - Iris: T 2 → 205.0, 2.5 → 196.0, 3.5 → 179.3; horizon 0 is *stronger* than her horizon 1 (220.9) —
    at T 1.5 the blur at horizon 1 costs more than the horizon gives.
  - Frank: T 0.7 → 229.5, 0.6 → 231.9, 0.5 → 235.3. Margo: T 0.6 → 234.7, 0.5 → 238.0.
  - The Magister's cost: T 0.5 → 5.00 ± 0.69; 0.3 → 2.25 ± 0.64; 0.2 → 0.82 ± 0.59; no mood at T 0.5 →
    5.33 ± 0.68 — the mood costs nothing measurable, the temperature is all of it. Calm: 244.3.
- **`sim check classic`, calibrated** (198 s, 60,500 matches): **every criterion passes**. Means:
  Timmy 157.4, Mrs. Pemberton 208.0, Lenny 198.4, Iris 204.2 | Frank 229.5, Margo 234.7 | the
  Magister 240.2. Closest pairs: Frank over Mrs. Pemberton 62.2% ± 1.7%, Margo over her 63.1% ± 2.4%;
  the Magister over Margo 53.9% ± 3.1%; his randomness 2.0 ± 0.8 points; Mrs. Pemberton's bonus
  60.2% (Margo 49.8%).
- **Color probes** (2,000–4,000 matches each):
  - After Classic's base changes: Mrs. Pemberton 250.9 (was 186.8), Margo 322.1, the Magister 329.2;
    Iris 285.8, Frank 250.5 unchanged — the tiers hold.
  - Lenny: chasing Yachts makes him **stronger** in Color (a Color Yacht pays +200): Yacht weight
    2.5 → 272.7, 3.5 → 277.1, 5 → 278.6 — into Iris's reach. Weakened in character: `reserveW` 0, T 4,
    quirks p 1 / 0.9 → 246.0, σ 70.5, 0.40 Yachts. Raw σ ties Margo's (69.7), σ / mean leads (0.287,
    next Frank 0.223); zeros 28.5% against Timmy's 29.3% and Mrs. Pemberton's and Frank's 28.5% (their
    colour boxes) — the user's D-021. Aces and Twos 0.3, Chance 0.4 → zeros 29.4%, 245.1; T 5 → 31.8%
    but 228.6.
  - The Magister's cost at T 0.3: 2.27 ± 2.26 over 4,000 pairs (calm 333.2).
- **`sim check color`, calibrated** (2,374 s, 98,000 matches — 36,000 paired for the cost): **every
  criterion passes**. Means: Timmy 207.8, Mrs. Pemberton 250.9, Lenny 244.8, Frank 250.5 | Iris
  285.2, Margo 322.1 | the Magister 331.7. Every strong–basic pair 69–92% (closest: Iris over Frank
  68.7%, over Mrs. Pemberton 69.4%); the Magister over Margo 54.5% ± 4.4%, over Iris 71.5%; his
  randomness 2.2 ± 0.7. Lenny: 0.407 Yachts (the Magister 0.345), zeros 29.4% (Mrs. Pemberton 28.5%
  — the thinnest margin of all), σ / mean 0.283 (Frank 0.222). Decision p95 ≤ 38 ms.
- **`sim check classic` again, with Lenny's new base** (149 s): every criterion passes; Lenny 182.9
  (σ 51.1, 0.300 Yachts), Frank over him 74.6%.
- **Breaks** (copied aside, restored, `md5sum`; unit and integration, 487 tests):

  | Break | Failing tests | Typecheck |
  |---|---|---|
  | A basic bot left out of the tier pairs (`runCheck.ts`) | 4: every K5 verdict list | pass |
  | The Magister judged by his estimate, not the interval (`runCheck.ts`) | 1: every criterion failing | pass |
  | The threshold stop on one side only (`runDuels.ts`) | 2: K3 above-or-below, runs on | pass |
  | The paired half-width from unpaired variances (`stats.ts`) | 2: K4 by hand, the constant difference | pass |
- **Mutation** (`npm run mutation`, 4 min 6 s; the end of the bots' mechanics, D-018): the whole
  **94.0%** (007: 96.9%) — the gaps in 008's and 009's code, killed in one pass by tests, then the
  touched files re-run:

  | File | Before | After |
  |---|---|---|
  | `Bot.ts` | 79.8% | 96.2% |
  | `choose.ts` | 93.1% | 100% |
  | `explain.ts` | 87.1% | 96.8% |
  | `quirks.ts` | 94.2% | 98.7% |
  | `scoreNow.ts` | 84.2% | 92.1% |
  | `draw.ts` / `exp.ts` | 89.2% / 87.9% | 94.6% / 90.9% |
  | `runCheck.ts` | 90.2% | 97.4% |
  | `runDuels.ts` / `runReport.ts` | 93.8% / 95.6% | 96.9% / 100% |

  What the gaps were: a quirk at horizon 0 and 1 never met through `Bot` (a forced box, a forced
  hold, a forced action that is also the best — taken, not drawn); horizon 0's alternatives and
  targets; "never hold all five" under randomness; `tableEffect` from a λ not 0; the truncation's
  exact edges; `exp(709.78)`; weights that overflow when built from values, not differences; the
  targets' order (found least likely first); Pemberton's and Timmy's quirks against a scripted V;
  Iris's trigger off Color, off rolls, on a flush; the best box on a tie; the check's tables per
  mode, progress lines, the cost's half-width and cap, the slowest profile, a threshold only
  touched. **Left — equivalent or unreachable**: messages (`Bot`, `profile`, `rng`, `args`); the
  variance identity (`stats.ts` ×6, as in 006–007); `scoreNow`'s caches (×3); `none` (a score never
  asks what it aims at); the close-out at 0 rolls (one box open); `tableAwareness ≥ 0` (0 moves
  nothing); `exp`'s cut-offs (the loop overflows or underflows the same); `weightedIndex`'s loop
  bound and top rounding; the main colour's tie and start (≥ 3 of 5 cannot tie); the 20% edge
  (no dice probability is 1/5); `?? []` fallbacks and `'none'` in `runCheck`; a threshold
  `!== undefined` (NaN never clears).

## Notes for the next session

- **The probes** are `sim/probe/probe.ts` and `variants.ts` — untracked, lint-silenced, to delete at
  step 6. Run: `cd sim; npx tsx probe/probe.ts <mode> <matches>`.
- **The roster is calibrated in code; `GAME-DESIGN.md` §9.1/§9.2 still show the starting values** —
  step 6 brings them over (Mrs. Pemberton, Lenny, Iris and Frank's Classic T, Margo, the Magister).
- **The full check logs** are in the scratchpad (`check009-color-1.log`, `check009-classic-2.log`);
  the numbers are already here. A Color check takes ≈ 40 minutes, Classic ≈ 3.
- Thinnest margins: Lenny's zeros 29.4% against Mrs. Pemberton's 28.5% (Color); Frank over Mrs.
  Pemberton 62.2% ± 1.7% (Classic). Any later change to either profile — re-run both checks.
- `npm run verify` has not been run in this step yet; unit and integration were green after step 4.

## Deviations from the plan

- **The styles' measures changed** (D-021, the user's): Lenny's spread as σ / mean, his zeros
  against all but Timmy — the criteria as written could not be met inside his tier.
- **`calm(profile)` names the copy apart** (`magistr calm`) and stills both modes' overrides — so
  the check can pair it, and a mode override of T can never leak into the tables.

## Blockers

None.
