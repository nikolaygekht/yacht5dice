# 003-match — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`)  ·  **Commits:** the one commit named `003-match`
**Capability advanced:** `MATCH` — status in `BUILD-PLAN.md` §4 updated to: done (engine only; the
screens are `APP-MATCH`).

## What shipped

All in `engine/src/`:

- **`match/Match.ts`** — the thing: rules, seats (kind + `Scorecard`), `current` (round, seat),
  `onTurn`, `dice` for the turn that is due, `advance()`, `isOver`, `standings`. Refuses a line-up
  the mode does not allow, passing the turn before the seat has written its box, and anything after
  the end.
- **`match/modes.ts`** — `freeGame`, `battle`, `duplicate`: each a line-up rule and a dice supply.
  The only place the modes differ.
- **`match/DiceSupply.ts`** (seam), **`OwnDice`** (a stream per seat), **`DuplicateScenario`**
  (`S[t][k][i]` drawn before the match; one turn's source handed out at a time).
- **`match/standings.ts`** — places by grand total, ties share a place: 1, 1, 3.
- **`match/TurnController.ts`** — the one new controller: `begin()`, `finish(box)`; `turn`,
  `canBegin`, `canFinish`.
- **`random/rng.ts`** — `deriveSeed(seed, purpose, …keys)` and `PURPOSE`.
- Changed: `ResultController` takes the card it writes into; `Scorecard.filled`; six rule codes
  (`lineUp`, `matchOver`, `turnOpen`, `noTurn`, `notRolled`, `boxNotWritten`).

Rules answered in `GAME-DESIGN.md`: ties share a place, 1, 1, 3 (§2.2, §13 q.3 closed); in Battle
the person moves first (§7.2).

## Deviations from the design

- `Match.onTurn` added, so the controller does not index the seats itself.

## What this step proved

- Turns go round by rounds, seats in line-up order, and the match ends after N rounds (M1).
- Free game (3 seats, Classic), Battle (Color) and Duplicate (Classic) play to the end through the
  controllers with hand-worked totals and standings, including a tie for first (M2).
- Duplicate gives both seats the same dice for the same holds and each its own `S[t][k][i]` when
  holds diverge, matching the independent oracle die by die; played the same way, both cards end
  equal (M3).
- In Free game a seat's dice do not depend on another seat's play (M4); the same seed and decisions
  replay the same match, another seed does not (M5).
- Standings by grand total with shared places (M6); line-ups per mode (M7); every out-of-order
  action refused with its code, changing nothing (M8); `deriveSeed` matches the oracle and keeps
  purposes and seats apart (M9).
- Each planned break reddens the tests of its promise (`STATE.md`, Breaks).

## Deferred

Who makes the bot's moves, and what it may see (`BotView`, Duplicate's "before turn t") —
`BOT-CORE`. Where the match seed comes from — `APP-MATCH`. Saving a match — `SAVE`. A
person-against-person match with a random first mover — not planned.

## For the next step

- A match is `new Match({ rules, mode, lineUp, seed })`; turns are `new TurnController(match)`:
  `begin()` → roll, hold through `turn.dice.get(i)`, `ScoringController.options(roll,
  match.onTurn.card)` → `finish(box)`; until `match.isOver`; then `match.standings`.
- The bot's own randomness takes `deriveSeed(matchSeed, PURPOSE.<new>, …)` — add its purpose to
  `PURPOSE`.
