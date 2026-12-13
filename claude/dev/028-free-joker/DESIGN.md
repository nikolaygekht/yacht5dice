# 028-free-joker — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The free Joker (D-053, `GAME-DESIGN.md` §4.4, §6.1–6.2): a Yacht rolled while the Yacht box is filled
may go in any empty box at full value — an upper box five of its face. **Verified by** the engine's
rules tests written red from the new §4.4, every bot and app test that leaned on the forced order
turned round, the regression snapshot of 018 changed only in matches with such a Yacht, and `sim
check` / `sim dominance` measured again in both modes.

**Capability:** `RULES`, `BOT-CORE` (`BUILD-PLAN.md` §4)  ·  **Governing sections:** `GAME-DESIGN.md`
§4.4, §5, §6.1–6.2 / D-053

## Not in this step

- Recalibrating the bots (`sim tables`): the user's — not done.
- The Rules screen's words for the Joker — 027, once this lands.

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `engine/src/scoring/scoring.ts` | Entity | `scoreFor`: an upper box under the Joker five of its face; `legalBoxes`: the empty boxes | the one place the rule lives |
| `engine/src/result/ResultController.ts`, `engine/src/rules/RuleViolation.ts` | Entity | `boxNotLegal` goes: no box is outside the legal set but a filled one or one not in the mode | orphans of the change |
| `engine/src/bot/scoreNow.ts` | Entity | Its comment: the Joker no longer narrows | the code reads `legalBoxes` |
| `app/src/match/matchView.ts` | Entity | `closed` no longer means "the Joker forbids it" | comment and tests |

## Seams

None new.

## Decisions

- **Everything that scores goes through `scoreFor` / `legalBoxes`**: checked by a search of the bot,
  the simulator and the app for an upper box counted another way.
- **A kept match replays** (D-047): the moves the old rule allowed are all allowed now; its format
  is unchanged.

## Open questions

- None.
