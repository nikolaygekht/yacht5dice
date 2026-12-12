# 018-bot-decide — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

`Bot.#decide` reads as the order of a decision — the close-out, the quirk, the risk, then the
horizon's options and the one choice — with the forced-or-drawn choice in one place, and not one
decision changes. Verified by a regression snapshot of every decision with every layer on, written by
the engine before the change and equal after it, field for field; by `riskZero` and the cross-engine
replay unchanged; and by break-the-code on each branch the snapshot must cover.

**Capability:** `BOT-CORE` (`BUILD-PLAN.md` §4)  ·  **Governing sections:** `GAME-DESIGN.md`
§8.3–8.9; D-019, D-037, D-038, D-043 ([`016-modes/CODEX-REVIEW.md`](../016-modes/CODEX-REVIEW.md) D)

## Not in this step

- Any change to what a bot decides, how many draws it makes, or in what order.
- The dominance oracle (`dominance.ts`, 013) stays as it is and independent of this code.

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `engine/src/bot/choose.ts` | Entity | `chooseOrForced(options, forcedAt, t, cutoffK, rng)`: the forced option with its regret from the best, or `choose`'s draw | the one place the forced-or-drawn rule lives; draws exactly as `choose` does, and nothing when forced |
| `engine/src/bot/Bot.ts` | Entity | `#decide` as the sequence: close-out → quirk → no roll left → risk → horizon 0 or look-ahead → explained choice | the steps become private methods with their inputs as arguments: `#closeOut`, `#drawQuirk`, `#risk`, `#horizonZero`, `#lookAhead`; the explanation a function of its inputs, no captured mutable state |

## Public surface

`chooseOrForced` exported from `choose.ts` beside `choose` (not from the engine's index: only the
bot uses it). `Bot`'s public surface unchanged.

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| the choice stream | `Rng` | a scripted stream | `chooseOrForced` draws as `choose`, and nothing when forced |
| the whole bot | `Bot.decide` over real matches | none: the real engine | the snapshot of every decision |

## Decisions

- **The snapshot is the gate, not new behaviour tests.** A refactor must not change a decision; the
  existing behaviour tests say what is right, the snapshot that nothing moved. It is written by the
  engine before the change (`DEV_APPROACH.md` §4: a labelled regression snapshot), each profile in a
  duel against the Magister and against Timmy (so the standings, the close-out and horizon 0 are in),
  both modes, every field of the decision — action, value, alternatives, reason, randomness, mood.
- **Break-the-code proves the snapshot sees each branch**: the close-out, a params quirk, a forced
  hold and a forced score at horizon 0 and in the look-ahead, the last roll, the risk at a certain
  loss — each broken by hand turns it red.
