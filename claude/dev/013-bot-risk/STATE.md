# 013-bot-risk — state

Live during phase 6 only. Short, current, and deleted-by-replacement rather than appended to
forever. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and decisions to
[`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** — (closed; `SUMMARY.md`)

## Done so far

- [x] step 1 — baselines at `30ffb3d`: `baseline/check-classic.txt` (every criterion passes, as in
  009), `baseline/check-color.txt` (running); the λ = 0 regression snapshot
  (`engine/test/integration/bot/riskZero.matches.test.ts`, 417 decisions, `data/riskZero.ts`)
- [x] step 2 — the oracle (`sim/src/dominance.ts`), `playDominance`, `runDominance`, `sim --
  dominance <mode>`, `wilson` in `stats.ts`, `boxValue` exported for it; tests green. both modes
  measured (`baseline/`). The user: **B** (D-037), and layer 1
  never chooses a dominated hold either (D-038)
- [x] step 3 — `engine/src/bot/dominance.ts` (`outcomesOf`, `dominates`, `undominated`),
  `expectation.ts` split (`reachedValues`, `holdOptions` with `held`), `Bot.ts` drops the dominated
  before `pick`; `GAME-DESIGN.md` §8.4, §8.8, §8.9. The λ = 0 snapshot holds (actions, values,
  targets; the alternatives lose the dominated, D-038). The old test that a cautious bot takes a
  zero in Yacht over holding four sixes now holds them — the hold dominates the zero. New tests:
  D-036's position with the measured tables, and layer 1 over the undominated; all three redden
  with the filter off. Engine: unit and integration green. Decision time not yet measured (the
  cores are busy with step 2's Color run)
- [x] step 4 — judged: `after/` — dominance 0 in both modes; `check` passes in both (with the
  recalibration below)
- [x] step 5 — break-the-code checks (below); `npm run verify` green (unit 569, integration 207, e2e); `after/dominance-color.txt`
  re-run on the final code: 0 of 60,564 by the criterion, 0 of 15,156 by layer 1

## Measurements

- **σ_ref** (for A): the σ of the holds the Magister chooses with one roll left, over his own `E_0` —
  Classic 2,330 holds: quartiles 4.8 / **7.4** / 9.8, p90 15.4; Color 293 holds: 5.6 / **8.1** / 11.0.
- **A against B on real positions** (Margo's V; `σ_ref` 7.4; λ = −0.4, −0.1, 0, +0.1, +0.5):
  - D-036's position (only Fives open, upper 54, 5 5 3 3 1): today 3 5 5 at λ = −0.4; **A and B both
    5 5**.
  - A Yacht chase with the bonus live (6 6 6 2 3, Yacht 50): at λ = −0.4 today and B keep 3 6 6 6 —
    not dominated (the 3 counts in the sum boxes) — A keeps 6 6 6.
  - Straight draw, an upper box: all three agree.
  - **A's certainty equivalent runs away on skewed holds**: at λ = +0.5, 90 against a mean of 17.8
    (D-036's position), 104 against 10.8 (the Yacht chase) — a rare +100 inside an exponential. A
    risk-seeking bot (Lenny; anyone behind, up to riskMax 0.5) would value every long shot above any
    sure score: the characters change and 009's calibration with them.
  - B changes only the dominated choices.
- **Classic, at `30ffb3d`** (`baseline/dominance-classic.txt`, 500 duels a profile against the
  Magister, the holds with one roll left): by the criterion 332 of 47,165 dominated (0.7%; Mrs.
  Pemberton 5.2%, Margo 1.5%, the Magister 0.3%); **by layer 1 5,718 of 13,108 (43.6%)** — Lenny
  66%, Iris 52%, Mrs. Pemberton 51%, Frank 40%, Margo 34%, the Magister 19%; about 2 points each.
- **Color, at `30ffb3d`** (`baseline/dominance-color.txt`, the same, 1,583 s on 30 workers): by the
  criterion 494 of 56,229 (0.9%; Mrs. Pemberton 7.8%, Margo 0.9%, the Magister 0.5%); by layer 1
  8,375 of 18,476 (45.3%) — Mrs. Pemberton 64%, Lenny 60%, Frank 56%, Iris 44%, Margo 32%, the
  Magister 19%.
- **`sim check` at `30ffb3d`** (`baseline/`): both modes pass, as in 009.
- **First judgement of B** (all 30 workers, the earlier `after/`, replaced): dominated holds 0 of
  51,744 by the criterion and 0 of 9,293 by layer 1 (Classic). The basic grew — Classic: Mrs.
  Pemberton 208 → 220, Lenny 183 → 198, Iris 204 → 218, Frank 230 → 235; Color: Mrs. Pemberton
  251 → 277, Frank 251 → 273, Lenny 245 → 263, Iris 285 → 294. Fails: Frank and Margo over Mrs.
  Pemberton (54.8%, 57.8%, Classic), Iris over her (59.5% ± 1.0%, Color); and decision p95 in Color
  135 ms (Lenny) against 41.6 ms at the baseline.
- **Decision time**, one thread, Color, 12 duels against the Magister: without the filter p95 7–7.7
  ms; with it, first 19–25 ms (a `Map` per hold and a comparator sort of up to 26,334 outcomes);
  now 10.6–12 ms: a certain option judged by the least and the most alone, the reached values
  sorted once per decision into groups, a hold's outcomes as probabilities by group, the least and
  the most of every kept multiset in one pass (`Judge`).
- **Mrs. Pemberton's T** (2,000 solo matches a value, ±1.8): Classic 0.8 → 219.8, 1.5 → 214.0, 2.5 →
  209.0, 3.5 → 202.5; Color 0.8 → 276.5, 2 → 260.0, 3.5 → 243.0, 5 → 223.0. **2.7** brings her back to
  her 009 means in both (208, 251); her upper bonus stays the most but the Magister's (57% Classic).
  `roster.ts`, §9.1, the roster test.
- **`after/` on 16 workers, Mrs. Pemberton at 2.7**: dominance **0** in both modes (Classic 0 of
  50,749 by the criterion and 0 of 10,385 by layer 1; Color 0 of 60,761 and 0 of 15,031). `check
  classic` — **every criterion passes** (Mrs. Pemberton 207.1; Frank and Margo over her 65.1%;
  decision p95 2.7 ms). `check color` — 14 of 15: Lenny's zeros (26.4%) fell below Mrs.
  Pemberton's (29.2%) — his junk keeps had made some, her blur makes more (D-021's style).
- **Zeros by T, Color** (3,000 solo matches, ±0.4): Mrs. Pemberton 1.5 → 26.5% (267.5), 2 → 27.7%
  (260.0), 2.7 → 29.2% (252.4); Lenny 4 → 26.5% (262.2), 5 → 28.5% (250.8). So in Color: **Mrs.
  Pemberton 2, Lenny 5** (§8.6's most) — his zeros above hers by 0.8, as 009's by 0.9. Classic as
  judged. `roster.ts`, §9.1, a roster test for every temperature.
- **`check color` again** (16 workers): **every criterion passes** — Lenny's zeros 28.7% over Mrs.
  Pemberton's 27.7%, his Yachts 0.413, his σ / mean 0.280; Iris over Mrs. Pemberton 69.0%; decision
  p95 30.9 ms (Lenny).
- **Break-the-code** (each file copied aside, restored, `md5sum`): the filter off — the three
  dominance tests of `Bot.test.ts` go red; the tails compared the wrong way — those and the
  `Judge`'s D-036 test; λ = 0 no longer 0 (`risk + 0.001`) — the λ = 0 snapshot and the nine
  tests that pin a hold's value by hand.

## Notes for the next session

What someone resuming this step needs that is not obvious from the diff: a half-finished refactor, a
test that is failing on purpose, a command that must be re-run.

## Deviations from the plan

Each one: what changed, why, and where `DESIGN.md`/`PLAN.md` were updated to match. Carried into
`SUMMARY.md` when the step closes.

## Blockers

What is stopping progress and what would unblock it.
