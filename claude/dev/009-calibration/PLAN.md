# 009-calibration — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (`unit`) | the tiers and the cutoff bound on the roster (K1, K2); paired differences (K4) | The roster's promises without a match |
| 2 Integration (`integration`) | `runDuels`'s threshold (K3) and `runCheck`'s verdicts (K5) on a fake runner | The check's logic, without playing |
| 3 Fault injection | a profile without a tier; `cutoffK × T` over 10 for a strong bot | — |
| 4 Acceptance | `*.matches.test.ts`: Full House = 30, every profile (K6); `sim check` in both modes (K7) | Configurability; the calibration itself |

**Expected values.** By hand: paired means and half-widths from a few numbers; verdicts from
results made to sit on each side of a threshold. The calibration's numbers come from the simulator
and are judged by the check — not by tests, which would take minutes and pin noise.

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **Tiers.** `Tier`, `tier` per mode in profile and roster; `GAME-DESIGN.md` §9 and §10.3 as D-020 | K1, K2 green |
| 2 | **The check.** `runDuels`' threshold; paired differences; `runCheck`; `sim check` | K3–K5 green; `sim check classic` runs and prints its verdicts on today's roster |
| 3 | **Classic.** Probes; Mrs. Pemberton, Iris, Frank, Margo, the Magister, Lenny | `sim check classic` passes |
| 4 | **Color.** Probes; the same knobs where Classic did not set them already; Classic re-checked if a base value moved | `sim check color` and `sim check classic` pass |
| 5 | **Configurability.** Full House = 30 | K6 green |
| 6 | **Close.** `GAME-DESIGN.md` §9.1 and §9.2 to the calibrated values; probes deleted; the four breaks; `npm run verify`; mutation testing (D-018: the end of the bots' mechanics) | every break reddens its tests; the gate green; mutation recorded |

## Gate

`npm run verify` exits 0 with every test of `DESIGN.md` §Acceptance among those it runs; both
`sim check` runs pass, recorded in `STATE.md`.

## Risks

| Risk | Cheapest early exposure |
|---|---|
| A character cannot reach its tier or style with knobs that fit it (R3) | Step 3 starts with the probes of the largest gaps (Iris and Frank in Classic, Lenny's style); a dead end goes back to the user |
| Changing a base value for one mode breaks the other | Mode overrides (`classic`, `color`) for mode-specific moves; both checks at step 4 |
| The Color check takes too long to iterate | Probes for the search (solo, one profile); the full check only to confirm |
