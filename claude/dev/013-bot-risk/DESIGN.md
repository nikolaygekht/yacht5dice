# 013-bot-risk — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The bots never choose, through their risk criterion, a hold that another option beats in every
outcome (first-order stochastic dominance, below); and the seven profiles stay in their tiers.
**Verified by** `npm run sim -- dominance <mode>` — the share of dominated holds chosen, by
profile and by the sign of λ_eff, measured before (sub-step 2) and after: none chosen by the
criterion; `npm run sim -- check <mode>` passing in both modes, against the baselines taken at
`30ffb3d`; the decisions at λ = 0 unchanged bit for bit (so the Magister's tables stand); `npm run
verify`.

**Capability:** `BOT-CORE` (reopened, D-036) and `SIM` (calibration) · **Governing sections:**
`GAME-DESIGN.md` §8.4 (hold evaluation, risk), §8.7 (λ_eff), §8.8 (layer 1), §8.9 (`value`),
§9.1, §10.3, §13 q.10 / D-012, D-016, D-019, D-020, D-036

## What "dominated" means here

For a hold `h` with `r` rolls left, its **outcome distribution** is the distribution of the value
the bot reaches by it, over the dice the reroll gives: with one roll left, `E_0` of the five dice
(the best legal box by the bot's own `V`, §8.3); with two, `E_1` of the dice after the first
reroll — the μ of the hold the bot would choose there (§8.4). "Score now" is a certain value, `V`
of the box. Option `a` **dominates** `b` when `P(X_a ≥ x) ≥ P(X_b ≥ x)` for every `x`, strictly
for some — whatever the bot's attitude to risk, `a` is at least as good. A criterion that respects
dominance never ranks `b` above `a`; `μ + λσ` does not (D-036).

The values are the bot's own: this is about the bot being consistent with what it believes, not
about its beliefs (reserve, weights) being right.

## Not in this step

- **Changing the bots' beliefs** — `V`, the tables, the weights, the horizons. Only how risk turns
  a distribution into a choice.
- **Layer 1 picking a dominated option within its cutoff** (§8.8) — a separate rule; measured in
  sub-step 2 and put to the user (below). If adopted, it is this step's; if not, nothing changes.
- **The 012 screen** — unchanged; its tests compare against the engine and follow it.

## Modules

Folders by purpose (D-010). *New* or **changed**.

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `sim/src/dominance.ts` | Entity (rule) | *new*: the oracle — for a decision's view and the bot's value function, each option's outcome distribution by brute force (every reroll sequence, its probability), and whether the chosen one is dominated, with the points it gives up (μ of the dominating option minus its own) | independent of `expectation.ts`'s recursion over multisets: enumerates sequences |
| `sim/src/runDominance.ts` | Controller | *new*: plays duels of every profile against the Magister, every layer on, and judges each hold decision with the oracle: the share dominated, by profile, by the sign of λ_eff, by layer (the criterion's choice or layer 1's), with the points lost | sized by precision (D-014): until the share's interval is narrow enough to tell 0 from the measured rate |
| `sim/src/cli.ts`, `args.ts` | Boundary | **changed**: `dominance <mode>` | |
| `engine/src/bot/dominance.ts` | Entity (rule) | *new* (B): `Judge` — per decision, lazily: the least and the most reached from every kept multiset, the reached values sorted once into groups, a hold's outcomes by group; whether one option dominates another. `undominated` — the options that may be chosen, without the dominated (D-037, D-038) | a certain option judged by its range alone |
| `engine/src/bot/expectation.ts` | Entity (rule) | **changed**: `reachedValues` apart from `holdOptions`, each option its `held` multiset | so the reached values are computed once |
| `engine/src/bot/Bot.ts` | Entity | **changed**: drops the dominated before `pick`, a quirk's choice excepted | the λ = 0 choices unchanged |
| `engine/src/bot/roster.ts` | Entity (data) | **changed**: Mrs. Pemberton T 2.7 / 2, Lenny T 5 in Color — the recalibration | §9.1 |
| ~~`engine/src/random/log.ts`~~ | — | not built: A rejected (D-037) | |

## The criterion — two candidates, chosen with the numbers of sub-step 2

**A. Exponential utility.** Rank by the certainty equivalent `CE = −(1/a) ln E[e^(−aX)]`, `a =
−2λ / σ_ref`: at a spread of σ_ref it agrees with `μ + λσ` to second order, and it respects
dominance by construction. `σ_ref` measured from play (the median σ of the holds chosen), not
picked. Inside `E_2` the choice by `E[e^(−aX)]` (no logarithm per multiset), the value carried the
μ (§8.4, §13 q.10 as adopted). Same cost as σ today (a second moment becomes an exponential moment)
plus one `ln` per option. Risk: on skewed holds — a Yacht chase with its +100 bonus live (+200 in
Color) — the two criteria may part far more than at second order; then every bot playing from
behind, and Lenny, change character, and 009's thinnest margins (Frank over Mrs. Pemberton 62.2%,
the Magister over Margo 53.9%) are exposed.

**B. `μ + λσ` over the undominated options only.** Keep the criterion and the calibration; drop
from the options every hold another option dominates, before ranking. Costs a distribution per
option per decision — measured in Color at horizon 2, where §8.10's budget is tightest.

Sub-step 2 tabulates both on real hold distributions (a Yacht chase with the bonus live, a straight
draw, an upper-box hold, the D-036 position) at λ = −0.4, ±0.1, +0.5, and measures B's cost. **The
user chooses** — it changes §8.4.

## Public surface

- `npm run sim -- dominance <classic|color> [--matches N]`.
- Engine: nothing new exported unless the oracle's shape is wanted by B (then the dominance test
  moves to the engine and the sim's oracle stays its independent check).

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| the bot's value function | `(box, dice) → V` | a hand-written one in the oracle's tests | dominance on distributions worked out by hand |
| the simulator's workers | `Runner` (006) | the in-process runner | `runDominance` over a few matches |

## Decisions

- **Baselines first**: `sim check` in both modes at `30ffb3d`, saved in `baseline/`, so the change is
  judged against numbers taken the same way, not against 009's summary.
- **λ = 0 unchanged bit for bit** is pinned by a test before the change: the Magister's tables are
  computed at λ = 0 (solo, no standings), so they stand.

## Open questions

- ~~**A or B**~~ — **B**, the user's (D-037).
- ~~**Layer 1 and dominated options**~~ — never a candidate, the user's (D-038).
- ~~**Recalibration**~~ — two temperatures, kept in this step (`SUMMARY.md`).
