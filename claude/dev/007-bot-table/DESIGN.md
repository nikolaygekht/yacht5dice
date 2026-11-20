# 007-bot-table — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The bot reads the standings (`GAME-DESIGN.md` §8.7): it sees its opponents' cards — in Duplicate as
they stood at the start of the round — projects every player's final score, takes risks when
behind and plays safe when ahead within its own `riskMax`, and closes out on its last turn. The
simulator plays real bot-against-bot matches and measures what reading the standings is worth. We
know it works when the projection, the deficit, the effective risk and the close-out give
hand-worked values, the bot never sees the person's current Duplicate turn, every profile still
plays whole matches legally, and the Magister with the standings is measured against itself
without — under `npm run verify`, plus the recorded runs.

**Capability:** `BOT-CORE` (`BUILD-PLAN.md` §4) — its last part.  ·  **Governing sections:**
`GAME-DESIGN.md` §8.1, §8.6, §8.7, §9.1; D-016.

## Not in this step

| Deferred | To |
|---|---|
| Randomness, mood, quirks — and with them the bot's own random stream | 008-bot-character |
| Calibrating `tableAwareness` and `riskMax` per character (all `riskMax` start at 0.5) | 009-calibration |
| The tables recomputed: they are the Magister's **solo** matches, where the standings do not exist | — (no change) |

## Modules

### `engine`

| Module | Role | Responsibility |
|---|---|---|
| `bot/profile.ts`, `bot/roster.ts` (changed) | Entity (rule, data) | Two more parameters: `tableAwareness` 0…1 and `riskMax` (`risk`…0.5); the roster's values from §9.1 |
| `scoring/scoring.ts` (changed) | Entity (rule) | `maxScoreFor(box, rules)` — the most a box can score, from the rules config |
| `result/Scorecard.ts` (changed) | Entity (thing) | `copy()` — the card as it is now, a separate card |
| `match/modes.ts` (changed) | Entity (rule) | Each mode says whether a seat sees the others as they stand or as at the start of the round (`Duplicate`: the start) |
| `match/Match.ts` (changed) | Entity (thing) | Keeps each card as it stood when the round began; `opponentsOf(seat)` — the other seats' cards as the mode lets a seat see them |
| `bot/BotView.ts` (changed) | Entity (rule) | `opponents: readonly CardView[]` — from `match.opponentsOf` |
| `bot/standings.ts` (new) | Entity (rule) | `projection`, `maxPossible`, `totalAfter` (my total if I score this box now), `deficit`, `effectiveRisk`; the close-out's two tests |
| `bot/Bot.ts` (changed) | Entity (thing) | Uses `λ_eff` for the whole decision; on its last turn, closes out; with `tableAwareness = 0` or no opponent, exactly as before |

### `sim`

| Module | Role | Responsibility |
|---|---|---|
| `sim/src/playDuel.ts` (new) | Controller | **Play one bot-against-bot match** (Free game, two bot seats; who moves first alternates with the index); return both grand totals |
| `sim/src/runDuels.ts` (new) | Controller | Duels in batches until the win share's 95% half-width is within the target, or the cap |
| `sim/src/runReport.ts` (changed) | Controller | Head-to-head from duels, not compared solo matches |
| `sim/src/args.ts`, `cli.ts` (changed) | Entity / Boundary | `sim effect <mode>`: the Magister with the standings against himself without |
| `sim/src/runner.ts`, `pool.ts`, `worker.ts` (changed) | Boundary | Carry duel jobs as well as solo ones |

## How the decision changes

```
λ_eff = clamp(λ + tableAwareness × clamp(D / 40, −1, 1) × 0.4, −0.5, riskMax)
on the last turn, tableAwareness > 0, opponents:
   a legal box whose totalAfter > every opponent's maxPossible → score the best such box by V now
   else my maxPossible < some opponent's grand total            → λ_eff = riskMax
```

`D` uses the bot's own tables for every player's projection. `turnsLeft` of an opponent is the
boxes it still has open.

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| opponents | `BotView.opponents: CardView[]` | cards written by hand (`test/support/card`) | projection, deficit, close-out in unit tests |
| tables | `BotTables` | the zero / fixed tables of 004 | projections worked by hand |
| where duels run | `MatchRunner` (006) | `InProcessRunner` | `runDuels` with loose targets |

## Decisions

- **Round-start cards are copies the match keeps**, taken when a round begins: `Scorecard.copy()`.
  The mode only says which list a seat gets; the bot cannot reach the live card in Duplicate.
- **`riskMax` is checked against `risk`** (`risk ≤ riskMax ≤ 0.5`): a ceiling below the bot's own
  appetite would change its play with no opponent at all.
- **Duels alternate the first seat** with the match index: the second player sees the first's
  round, a small edge, so it is shared evenly.

## Acceptance

| # | Promise | Proved by |
|---|---|---|
| T1 | Parameters | `tableAwareness`, `riskMax` in range, `riskMax ≥ risk`; the roster as §9.1 |
| T2 | What the bot sees | Battle: the person's card including this round; Duplicate: as at the round's start; **fairness** — two Duplicate matches identical up to round t, the person playing round t differently: the bot's round t is identical |
| T3 | Projection and bounds | `projection` (the bonus counted once), `maxPossible`, `maxScoreFor`, `totalAfter` with bonuses, by hand |
| T4 | Effective risk | the formula by hand: behind, ahead, the clamp at `riskMax` and at −0.5, `tableAwareness = 0`, no opponent |
| T5 | Closing out | last turn: a winning box scored at once (the best by `V` of the winning ones); a guaranteed loss plays at `riskMax`; neither before the last turn nor with `tableAwareness = 0` |
| T6 | Still legal | every profile plays whole matches with opponents (bots and a person) legally; a two-bot match replays from its seed |
| T7 | Measured | duels: the Magister with the standings against himself without, in both modes — the win share with its 95% interval; the report's head-to-heads from duels |

Breaks before close: the deficit's sign flipped (`standings.ts`); `riskMax` ignored (`standings.ts`);
Duplicate shows live cards (`modes.ts`); the close-out checks only the first opponent (`standings.ts`).

## Open questions

None — answered by the user (D-016).
