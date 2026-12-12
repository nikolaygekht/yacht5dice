# 019-match-turn — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`: unit 643, integration 254, e2e 80 + 24
skipped by design)  ·  **Commits:** the one commit named `019-match-turn`
**Capability advanced:** `APP-MATCH` — still in progress. The third of D-043's steps for the code
review ([`016-modes/CODEX-REVIEW.md`](../016-modes/CODEX-REVIEW.md) A, #4, #5, #8, the worker's
data, the unused projection).

## What shipped

- **The engine says what a turn wrote.** `TurnController.finish(box)` returns a `TurnResult` —
  round, seat, box, score (the box's; bonuses are the card's); `ResultController.commit` returns the
  score; a scored `BotStep` carries the result.
- **The bot's turn is its own controller.** `app/src/match/BotTurnPlayer.ts`: the beats, skip,
  cancel, D-034's fallback, the write told to the screen before the step that shows it; it returns
  the turn's result, or null when cancelled. `MatchSession` keeps the match, the commands, Play
  again, close and the listeners; every write's last move is the engine's result; `run` returns
  nothing (the screen reads `view` on being told).
- **The heading is the turn on screen** (#8): `BotShown.round`; while a bot's turn shows, its round.
- **The keyboard** (#5, D-044): Enter and Space on a control the keyboard focused
  (`:focus-visible`) are that control's — Tab to Menu and Enter asks to leave, nothing rolls; after a
  tap the game's keys work as before.
- **The wire** (#4, security): every alternative checked as the chosen action is, so an illegal one
  sends the request to the page's fallback (D-030) rather than breaking the screen; a card's bonus
  counts bounded by the boxes written, a score by its box's most.
- **Tests:** layer 1 — `finish`'s result (a legal zero, a Yacht bonus apart), the scored step, the
  wire's refusals, the view's round. Layer 2 — `BotTurnPlayer`'s result and cancel; the session's
  round at the scoring beat. Layer 3 — a fake worker's illegal alternative. e2e — Tab to Menu and
  Enter, in Chromium and WebKit.

## Deviations from the design

- The player's own tests are two; the session's tests hold its beats, unchanged.

## Left for later

020 the line-up (B, C's end, a name with markup); then 021 the PWA (D-043).
