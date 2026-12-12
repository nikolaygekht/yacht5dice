# 019-match-turn — state

Live during phase 6 only. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and
decisions to [`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** —

## Done so far

- [x] step 1 — `ResultController.commit` returns the score; `TurnController.finish` a `TurnResult`;
  the scored `BotStep` carries it (layer 1 red first)
- [x] step 2 — `decodeDecision` checks every alternative as the chosen action; `decodeCard` bounds
  the bonus counts by the boxes written (none of Color's in Classic) and each score by its box's
  most (layer 1 red first — a billion Color Yacht bonuses took 1.1 s to restore before). Layer 3: a
  fake worker replying with an alternative that writes a written box — red with the old wire, the
  page's fallback deciding with the new
- [x] step 3 — `BotTurnPlayer` plays a bot's turn (its beats, skip, cancel, D-034's fallback) and
  returns the engine's result; the session uses it and every write's result; `run` returns nothing;
  012–016's session tests unchanged and green
- [x] step 4 — `BotShown.round`; the heading's round is the shown turn's (layer 1 red first; the
  session's scoring beat shows round 1)
- [x] step 5 — D-044; `App.svelte`: Enter and Space on a control matching `:focus-visible` are its
  own. e2e: Tab to Menu and Enter, before the first roll and with a box chosen — red before in both
  engines, green after; the keyboard playthrough green
- [x] step 6 — `npm run verify` green (unit 643, integration 254, e2e 80 + 24 skipped by design)

## Deviations from the plan

- **The bot player's own tests are two** (its result; cancelled while a decision is pending): the
  beats, skip, the fallback and the late answer are the session's tests already, unchanged, and now
  run through the player.
- **The session's `#closed` went**: the player's cancel is what stops a left match.
