# 019-match-turn — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The engine says what a written turn was, and the app shows that, not a guess: the session reads the
result of a person's write, a bot's write and the fallback's from the engine; a bot's turn is played
by a controller of its own; the heading shows the round of the turn on screen; Enter and Space on a
control the keyboard focused do what that control does; a worker's reply with an alternative it may
not offer goes to the page's fallback like any other bad reply; the session's command returns
nothing. Verified by a red test first for each of [`016-modes/CODEX-REVIEW.md`](../016-modes/CODEX-REVIEW.md) #4, #5, #8 and A's legal zero.

**Capability:** `APP-MATCH` (`BUILD-PLAN.md` §4)  ·  **Governing sections:** `GAME-DESIGN.md` §2,
§6.3, §8.2; D-026, D-028, D-030, D-034, D-043, D-044

## Not in this step

- The line-up's shapes, `MatchEnd` from the standings, a name with markup: 020 (D-043).
- A roving tabindex for screen readers (D-026: `POLISH`).

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `engine/src/result/ResultController.ts` | Controller | `commit` returns the score written in the box | the bonuses stay the card's |
| `engine/src/match/TurnController.ts` | Controller | `finish(box)` returns the turn's result: round, seat, box, score | `TurnResult`, immutable, exported |
| `engine/src/bot/BotTurnController.ts` | Controller | A `scored` step carries the turn's result | |
| `engine/src/bot/wire.ts` | Entity | One legality check for the chosen action and every alternative; a card's bonus counts bounded by its written boxes, none of Color's in Classic, each score within its box's most | #4, security |
| `app/src/match/BotTurnPlayer.ts` (new) | Controller | One bot turn, a beat a step: decide, wait, show, skip, cancel; the fallback of D-034; returns the turn's result, or null when cancelled | owns its waits and their cancellation (A.2); `Pace` and `Decider` as before |
| `app/src/match/MatchSession.ts` | Controller | The match, the commands, Play again, close, the listeners; the bots' turns through `BotTurnPlayer`; each write's result from the engine; `run` returns nothing | A.1, A.2, performance |
| `app/src/match/botTurnView.ts`, `matchView.ts` | Entity | The bot's turn on screen carries its round; the heading's round is that while it is shown | #8 |
| `app/src/App.svelte` | Boundary | Enter and Space on a control focused by the keyboard (`:focus-visible`) are the browser's; elsewhere D-026's keys | #5, D-044 |

## Public surface

Engine: `TurnResult`; `TurnController.finish` and `ResultController.commit` return it / the score;
`BotStep`'s `scored` has `result`. App: `BotTurnPlayer`; `MatchSession.run(command): void`;
`BotShown.round`.

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| the pace | `Pace` | a controlled pace: each beat released by the test | the heading during the scoring beat; skip; exit during a pending answer |
| the decider | `Decider` | scripted answers, a never-answering one, a rejecting one | the fallback, a refused score, exit pending |
| the worker | `WorkerPort` | a fake port that replies with an illegal alternative | #4: the fallback decides, the turn completes (D-030) |
| the rules | `ModeRules` / `RulesConfig` | a scripted mode giving a zero | a legal zero recorded as 0 from the result |

## Decisions

- **D-044** (new): Enter and Space on a control the keyboard focused are the control's. A pointer's
  click leaves no `:focus-visible`, so after tapping a die Enter still rolls (D-026).
- **The result is the engine's**: no reading back of the card, no `?? 0`.
- **The round shown is the turn's**: the bot's turn carries the round it was played in; the heading
  reads it while the turn is on screen, the match's otherwise — and at the end the last.
