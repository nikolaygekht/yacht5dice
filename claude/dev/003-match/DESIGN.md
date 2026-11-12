# 003-match — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

A whole match, in `engine/`, with no interface: one to four seats, human or bot, take their turns in
order until every card is full, and the match gives its standings — in Free game, Battle and
Duplicate, Classic and Color. We know it works when matches in every mode play to the end through
the controllers with hand-worked results, Duplicate gives both seats the same dice for the same
holds, each seat's dice in Free game and Battle do not depend on what anyone else does, the same
seed and the same decisions replay the same match, and every out-of-order action is refused — under
`npm run verify`.

**Capability:** `MATCH` (`BUILD-PLAN.md` §4) — the rest of it, after the turn in step 002.
**Governing sections:** `GAME-DESIGN.md` §2.2 (turn order, ties), §7, §8.7 (reproducibility).

## Not in this step

| Deferred | To |
|---|---|
| Bots making moves, profiles, `BotView` — a seat is marked *bot*, but the caller still drives its turns | `BOT-CORE` |
| What the bot may see in Duplicate — the opponent's card *before* turn t (§7.3, §8.1) | `BOT-CORE`, which builds `BotView` |
| Where the match seed comes from (`crypto.getRandomValues`) | `APP-MATCH` — the engine takes a seed |
| Saving a match, high scores | `SAVE` |
| Player names, screens | `APP-MATCH`, the string table |

## Principles for this step

The user's condition: **single responsibility, and controllers kept clean** — no controller that
grows a method for every question someone might ask.

- **A controller runs one use case.** It holds only that use case's state, and it has a command and
  a query or two — not a menu.
- **A question about a thing is asked of the thing.** Whose turn it is, whether the match is over,
  the standings — those are the match's own state, so they are the match's getters, not a
  controller's.
- **A rule is a function or a strategy object**, chosen once when the match starts — the mode is
  never tested with `if` along the way (`DEV_APPROACH.md` §3.2).
- **No pass-through controllers.** If a "controller" would only forward to one entity, there is no
  controller.

## Modules

New folder `engine/src/match/`; one function added to `random/rng.ts`; one constructor changed in
`result/`.

### Entities — things

| Module | Responsibility | Guards |
|---|---|---|
| `match/Match.ts` | **One match**: its rules, its mode, its seats (each a kind — human or bot — and a `Scorecard`), whose turn it is (`current`: `round` 1…N and `seat`, none once over; `onTurn`, that seat), the `DiceSource` the turn that is due rolls from (`dice`); `advance()` passes the turn on; `isOver`; `standings` | the line-up suits the mode; `advance()` only after the seat on turn has written its box for this round; nothing advances once the match is over |
| `result/Scorecard.ts` (002, one getter added) | `filled` — how many boxes are written; the match reads it to know the seat on turn has written its box | — |

### Entities — rules

| Module | Responsibility | Notes |
|---|---|---|
| `match/modes.ts` | `ModeRules` — what makes a mode: which line-ups it allows and where its dice come from. Presets `freeGame`, `battle`, `duplicate` | the one place the three modes differ; resolved once into the match (OCP) |
| `match/OwnDice.ts` | Dice for Free game and Battle: each seat its own random stream, seeded from the match seed and the seat — what one seat holds never changes another seat's dice | implements `DiceSupply` |
| `match/DuplicateScenario.ts` | Dice for Duplicate: the scenario `S[t][k][i]` of §7.3, drawn from the match seed before the match; every seat gets turn t's dice from it | implements `DiceSupply`; the scenario is never exposed — only one turn's `DiceSource` at a time |
| `match/standings.ts` | Places from grand totals; equal totals share a place and the next places are skipped — 1, 1, 3 (§2.2) | pure function over the cards |
| `random/rng.ts` — `deriveSeed`, `PURPOSE` | A seed for a purpose, from the match seed and small integer keys: `deriveSeed(matchSeed, purpose, …keys)`; the purposes are named in one place, `PURPOSE`, so no two collide | the same keyed scheme §8.7 asks for the bot's own draws; seat dice, the scenario and later the bot never share a stream |

### The seam

| Module | Responsibility |
|---|---|
| `match/DiceSupply.ts` | `sourceFor(seat, round): DiceSource` — the `DiceSource` (step 002) that seat's turn in that round rolls from. A mode builds its supply from the seed (`ModeRules.dice`); a test can hand the match a scripted one through its own `ModeRules` |

### Controllers — use cases

| Module | One use case | Holds | Commands | Queries |
|---|---|---|---|---|
| `match/TurnController.ts` (new) | **Play the turn that is due.** Opens a turn for the seat on turn with that seat's dice; closes it by committing the chosen box into that seat's card and passing the turn on | the open turn's `RollController`, or none | `begin()`, `finish(box)` | `turn` (the open `RollController` or none), `canBegin`, `canFinish` |
| `dice/RollController.ts` (002, unchanged) | Roll the dice | the turn's dice, rolls used | `roll()` | `dice`, `rollsUsed`, `canRoll` |
| `scoring/ScoringController.ts` (002, unchanged) | Show what the roll would score | nothing | — | `options(roll, card)` |
| `result/ResultController.ts` (002, **changed**) | Commit a turn into a card | **the card it is given** — no longer one it creates | `commit(box, roll)` | — |

That is the whole list: **one new controller**. Starting a match is `new Match(…)` — the match checks
its own line-up, so a "setup controller" would only forward to it. Standings, whose turn it is and
whether the match is over are the match's getters — a "result-of-the-match controller" would only
forward to them.

**Why `ResultController` changes.** In 002 it created the card it wrote into — fine for one player,
wrong for four: a card belongs to its seat, and the match must own it. Now
`new ResultController(seat.card)`; the rules come from `card.rules`. Its one command and its checks
stay as they are.

## How it fits together

```
const match = new Match({ rules: colorRules, mode: duplicate, lineUp: [human, bot], seed })
const turns = new TurnController(match)

while (!match.isOver) {
  const rolls = turns.begin()                       // seat on turn, its dice for this round
  rolls.roll()
  rolls.dice.get(0).hold()                          // the die's own business (002)
  rolls.roll()
  scoring.options(rolls.dice.values, match.onTurn.card)    // legal boxes
  turns.finish(box)                                 // commit into that seat's card, pass the turn
}
match.standings                                     // [{ seat, grand, place }]
```

- **Turn order** is the same in every mode: rounds 1…N (N = the boxes of the rules), seats in
  line-up order within a round. Duplicate's "the player plays turn t first, then the bot" (§7.3) is
  this order with the human in seat 0 — which Duplicate's line-up rule requires.
- **The dice differ by mode, and only the `DiceSupply` knows how.** `TurnController.begin()` takes
  `match.dice` and hands it to a new `RollController`. It never asks which mode it is in.
- **Refused, with a `RuleViolation`, changing nothing** — new rule codes in brackets: a line-up the
  mode does not allow (`lineUp`); `begin()` while a turn is open (`turnOpen`) or after the match is
  over (`matchOver`); `finish()` with no open turn (`noTurn`) or before the first roll
  (`notRolled`); `advance()` before the seat on turn has written its box (`boxNotWritten`) or after
  the match is over (`matchOver`); a commit the card's rules refuse (002) — the turn stays open, so
  the player can choose another box.

## Decisions

- **Each seat has its own dice stream in Free game and Battle**, seeded by `deriveSeed(matchSeed,
  DICE, seat)`. Rejected: one stream for the whole match — then the bot's dice would depend on how
  many dice the human rerolled, so the same seed would give the bot different games whenever the
  human played differently. Each seat's dice are a function of the seed and that seat's own
  holds only.
- **The Duplicate scenario is drawn in full before the first turn** (§7.3), from
  `deriveSeed(matchSeed, SCENARIO)`, in the order turn, roll, position. Roll k of turn t, position i,
  always gets `S[t][k][i]` — so equal holds give equal dice, and diverging holds give each seat
  "what would have come up for them".
- **Battle and Free game share `OwnDice`**; Battle differs only in its line-up. Three modes, two dice
  supplies, no `if (mode …)`.
- **`deriveSeed` is a hash of 32-bit words** — the seed and the keys folded through SplitMix32's
  mixing step — integer-only like the rest of `rng.ts`. Purposes are named constants (`DICE`,
  `SCENARIO`; the bot's come in `BOT-CORE`).
- **`ResultController` takes the card** (above). Its tests change to construct the card first.
- **Seats are `{ kind: 'human' } | { kind: 'bot' }`** for now; the bot's profile joins in `BOT-CORE`.
  The kind is needed today only for the line-up rules.
- **The person moves first in Battle and Duplicate** (`GAME-DESIGN.md` §7.2, §7.3): both modes allow
  exactly the line-up human, bot. A person-against-person match would draw the order from the seed;
  it is not planned, and nothing here anticipates it.
- **Ties share a place, 1, 1, 3** (`GAME-DESIGN.md` §2.2) — no tie-break.
- **Free game allows any mix of 1–4 seats**, bots only included — §7.1 says "any mix", and the
  engine does not second-guess it.

## Acceptance

| # | Promise | Proved by |
|---|---|---|
| M1 | Turns go round in order: rounds 1…N, seats in line-up order | a 3-seat Free game: the sequence of (round, seat) the match reports, start to end |
| M2 | A match plays to the end in every mode through the controllers | Free game with 3 seats (Classic), Battle (Color), Duplicate (Classic) with scripted decisions; final totals and standings worked out by hand |
| M3 | Duplicate: equal holds, equal dice; diverging holds, each gets `S[t][k][i]` for its own positions | two seats holding the same then different dice in one turn; compared die by die with the scenario's dice |
| M4 | Own dice are independent | Free game: seat 1's dice for a whole match are the same whatever seat 0 holds |
| M5 | Replay: the same seed and the same decisions give the same match | a match played twice from one seed — every die and every card equal; and a different seed gives different dice |
| M6 | Standings: by grand total, equal totals share a place | hand-made cards: distinct totals, a tie for first, a tie in the middle |
| M7 | Line-ups per mode | Free game 1–4 seats of any kind; Battle and Duplicate exactly human, then bot — anything else refused (`lineUp`) |
| M8 | Out-of-order actions are refused and change nothing | one test each (layer 3): `begin` twice, `begin` after the end, `finish` with no turn or before a roll, `advance` before the box is written |
| M9 | `deriveSeed` is repeatable and spreads | a known-answer vector from the independent Python oracle (extended); distinct seeds for seats 0…3 and the scenario over seeds 0…9,999 |

Expected values are worked by hand from `GAME-DESIGN.md`, or come from the Python oracle — never
from the code under test. The gate is `npm run verify`; breaks before close: the turn order
skipping a seat, Duplicate giving the bot a fresh roll, one stream shared by all seats, a tie given
two different places.

## Questions answered

1. **Ties** — equal grand totals share a place; the next places are skipped (1, 1, 3). Written into
   `GAME-DESIGN.md` §2.2; §13 q.3 closed.
2. **Who moves first in Battle** — the person, always. Written into `GAME-DESIGN.md` §7.2, with the
   note that a person-against-person match would draw the order at random.
