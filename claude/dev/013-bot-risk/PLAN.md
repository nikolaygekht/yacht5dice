# 013-bot-risk — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit | The oracle: dominance on distributions worked out by hand (a hold that keeps a die no box can use; two holds with crossing tails — neither dominates; "score now" against a hold); the D-036 position (Fives open, upper 54, λ = −0.4), with one roll left and with two: the chosen hold is not dominated; layer 1 over the undominated only; a position from a real match where judging over E_0 instead of the next choice's values would choose otherwise (a regression snapshot, labelled). λ = 0: 422 calm decisions — actions, values, targets — equal to the committed engine's (a regression snapshot, labelled). ~~If A: `ln`…~~ — A rejected (D-037) | the rule itself, exhaustively, without a match |
| 2 Component | `runDominance` over a few matches on the in-process runner: counts add up, every hold judged; the replay harness's matches through the wire still equal the direct path | sequencing of the tool |
| 3 Fault | — | nothing hostile is new: the inputs are the engine's own views |
| 4 Acceptance | `sim -- dominance` in both modes: no dominated hold chosen by the criterion; `sim -- check` in both modes passing; `replay.spec.ts` and `worker.spec.ts` in Chromium and WebKit (the new value's bits agree across engines); `battle.spec.ts` (012's gate) | whether the bots, as played, are both consistent and still in their tiers |

**Expected values.** Dominance cases built by hand from §3–6 and the bot's `V` written in the test;
the λ = 0 snapshot and the two-rolls position are regression snapshots, labelled as such.

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **Baselines.** `sim check classic` and `color` at `30ffb3d`, saved in `baseline/`; the λ = 0 regression snapshot test | the two runs saved; the snapshot test green |
| 2 | **Measure.** `sim/src/dominance.ts` (oracle) with its unit tests, `runDominance`, `sim -- dominance <mode>`; the share of dominated holds chosen, by profile, by λ's sign, by layer, the points lost; A and B tabulated on real hold distributions, B's cost in Color. **The user chooses A or B, and the layer-1 rule** | unit tests green; the measurement in `STATE.md`; the user's answers in `DECISIONS.md` |
| 3 | **The rule** (B, D-037, D-038): `dominance.ts` (`Judge`, `undominated`), `Bot.ts`; `GAME-DESIGN.md` §8.4, §8.8, §8.9, §8.10 | layer 1 green; λ = 0 snapshot unchanged; replay e2e green |
| 4 | **Judge.** `sim -- dominance` → none, by the criterion or by layer 1; `sim -- check` in both modes; the profiles that grew recalibrated (T) | both pass |
| 5 | **Close.** Break-the-code checks; the sketch's debug note (`DeskBotTurn`); `BUILD-PLAN.md` §4; `npm run verify` | `npm run verify` |

**Break-the-code checks**: the filter off — the dominance tests of `Bot.test.ts` go red; the tails
compared the wrong way — those and the `Judge`'s; the judge given E_0 instead of the next choice's
values — the two-rolls regression goes red; λ = 0 no longer 0 — the snapshot and the hand-worked
hold values go red.

## Gate

`npm run verify`, with `sim -- dominance` and `sim -- check` passing in both modes.

## Risks

- **A changes the characters** on skewed holds (Yacht chases); sub-step 2 tabulates it before any
  engine change.
- **B costs time** in Color at horizon 2; measured before it is chosen.
- **The check is slow** (Color ≈ 40 min a run): runs in the background; a failure that needs
  parameters moved becomes its own step.
