# 013-bot-risk — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`; `sim check` and `sim dominance` in
both modes)  ·  **Commits:** the one commit named `013-bot-risk`
**Capability advanced:** `BOT-CORE` — done again: no dominated option is chosen (D-037, D-038);
`SIM` — `dominance <mode>`, and the roster recalibrated where it grew.

## What shipped

- **The rule** (`GAME-DESIGN.md` §8.4, §8.8, §8.9; D-036–D-038): before a bot chooses with rolls
  left, every option another one dominates is dropped — first-order stochastic dominance over the
  bot's own values (E_0 with one roll left, the μ of its next choice with two; "score now" a certain
  V). A hold is dropped when any option dominates it, a score now when a hold does; scores are not
  compared with one another (layer 1's blur among boxes stays). Layer 1's candidates are
  undominated too; a quirk's choice stays the quirk's. `μ + λσ`, λ and the tables are unchanged;
  the calm bots' choices at λ = 0 are unchanged bit for bit.
- **`engine/src/bot/dominance.ts`** — `Judge` (per decision, lazy: the least and the most reached
  from every kept multiset in one pass; the reached values sorted once into groups; a hold's outcomes
  as probabilities by group; a certain option judged by the range alone), `undominated` (the best
  undominated and those within layer 1's window). `expectation.ts` split: `reachedValues`,
  `holdOptions` with `held`. `Bot.ts` filters before `pick`. `boxValue` exported for the simulator.
- **`sim`** — `dominance.ts` (an independent brute-force oracle over the rerolled dice),
  `playDominance`, `runDominance`, `npm run sim -- dominance <mode>` (500 duels a profile against
  the Magister; the holds with one roll left judged, by profile, by λ's sign, by who chose); `wilson`
  in `stats.ts`; a `DominanceRunner` beside `MatchRunner`.
- **The roster** (§9.1): Mrs. Pemberton T 0.8 → **2.7** Classic, **2** Color; Lenny T 4 → **5** in
  Color. Their weakness had been, in good part, layer 1's junk keeps. Confirmed by the user as they
  stand — finer tuning later, if playing asks for it (Mrs. Pemberton in Classic ends where she was,
  208 → 207; Lenny in Color gives back most of his gain, 245 → 263 → 251).
- **Tests**: the oracle and `wilson` (sim); `Judge` and its ranges, D-036's position with the
  measured tables with one roll left and with two, layer 1 over the undominated, a temperature row
  per mode (engine); regression snapshots — 422 calm decisions at λ = 0 written at `30ffb3d`
  (`riskZero.matches.test.ts`), and a position from a real match where judging two rolls ahead over
  E_0 instead of the next choice's values would choose otherwise (`twoRolls.matches.test.ts`).
- **Measurements** in `baseline/` (at `30ffb3d`) and `after/`: `check` and `dominance` in both modes.

## The numbers

| | Classic before → after | Color before → after |
|---|---|---|
| dominated by the criterion | 332 of 47,165 (0.7%) → **0** | 494 of 56,229 (0.9%) → **0** |
| dominated by layer 1 | 5,718 of 13,108 (43.6%) → **0** | 8,375 of 18,476 (45.3%) → **0** |
| Mrs. Pemberton | 208.0 → 207.1 | 250.9 → 260.0 |
| Lenny | 182.9 → 197.8 | 244.8 → 250.9 |
| Iris | 204.2 → 217.6 | 285.2 → 293.8 |
| Frank | 229.5 → 234.8 | 250.5 → 272.8 |
| Margo | 234.7 → 236.5 | 322.1 → 325.9 |
| the Magister | 240.2 → 241.0 | 332 → 331.6 |
| `sim check` | 13 of 13 | 15 of 15 |

The weak got stronger, as the user accepted (D-038); the tiers hold. Decision time: one thread,
Color, p95 7–7.7 ms without the filter, 10.6–12 ms with it; `check`'s p95 under load 30.9 ms
(16 workers) against 41.6 ms at the baseline (30 workers).

## Deviations from the design

- **Layer 1 joined the step** (D-038): the measurement showed it made 17 times the criterion's
  dominated choices. And so did the **recalibration** — two temperatures, small enough to stay.
- **Option A was measured and rejected** (D-037): its certainty equivalent ran away on skewed holds.
- **The λ = 0 snapshot is calm** (no streams, the tables' own way of playing), and compares actions,
  values and targets: the alternatives lose the dominated ones by design.
- **Dominance had to be fast**: the first version (a `Map` per hold, a sort per hold) tripled the
  decision time in Color — p95 135 ms under 30 workers; the `Judge` brought it to 1.5×.
- An old test asserted the dominated choice: a cautious bot took a zero in Yacht over holding four
  sixes (never worse, 50 one time in six); it now holds them.
- The runs moved to half the cores (16 workers), the user's.

## What this step proved

- With one roll left, no bot chooses a dominated hold — not by its criterion, not by chance — over
  ~137,000 judged holds in both modes, by an oracle independent of the engine's search. With two
  rolls left the same rule applies; it is tested on fixed positions, not counted by the oracle.
- The fix changes nothing a calm bot does at λ = 0: the Magister's tables stand.
- With two temperatures moved, every tier and every style of §10.3 holds in both modes.

## Deferred

- Inside `E_2` the next choice is still `μ + λσ` alone (§8.4): the bot's estimate of its next
  decision, which, when it comes, is made by the rule.
- `sim dominance` judges the holds with one roll left only; with two, its oracle would need the
  bot's next choices (the engine's rule covers both).
- Mutation testing of `dominance.ts`, `Bot.ts`, `wire.ts`, `WorkerDecider.ts`, `MatchSession.ts` —
  the next periodic run (D-018).

## For the next step

- **014** — the menus (D-036). The bots are as calibrated; a change to a profile re-runs both
  checks (Classic ≈ 2 minutes, Color ≈ 50 on 16 workers).
- **The thinnest margins now**: Frank over Iris 61.5% ± 1.3% and Margo over Iris 61.9% ± 1.9%
  (Classic); Lenny's zeros over Mrs. Pemberton's by one point (28.7% / 27.7%, Color). Lenny's Color
  T is at §8.6's ceiling (5): that lever is spent.
