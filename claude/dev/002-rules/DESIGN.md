# 002-rules — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The game's mechanics and rules, in `engine/`, with no interface, ready for the match flow, the bots
and the screens to build on: the random generator, the dice and a turn's rolls and holds, what each
box would score, writing a score into the card with the Joker rule and the bonuses, and the totals —
for Classic and Color. We know it works when one player can play a whole Classic match (13 turns) and
a whole Color match (17) through the controllers alone, the totals equal the ones worked out by hand
from `GAME-DESIGN.md`, every illegal action is refused, and the generator passes its repeatability,
non-repetition and uniformity tests (§Acceptance) — all under `npm run verify`.

**Capability:** `RULES` (`BUILD-PLAN.md` §4), and the single-turn part of `MATCH` (rolls and holds,
`GAME-DESIGN.md` §2). **Governing sections:** `GAME-DESIGN.md` §1–§6, §8.7 (reproducibility);
`BUILD-PLAN.md` §3.2; `DEV_APPROACH.md` §3.

## Not in this step

| Deferred | To |
|---|---|
| Players, turn order, the match's end, winner and ties (§2.2), Free game / Battle / Duplicate (§7) | `MATCH` |
| The Duplicate scenario `S[t][k][i]` — only the seam it plugs into (`DiceSource`) is designed here | `MATCH` |
| The bots, `BotView`, the keyed `rng = hash(matchSeed, playerId, …)` for their choices (§8.7) | `BOT-CORE` |
| Where the match seed comes from (`crypto.getRandomValues`) — a boundary in `app` | `MATCH` / `APP-MATCH` |
| Replaying the generator in Chromium and WebKit (R1) | `BOT-CORE`, with the determinism replay (`BUILD-PLAN.md` §3.2) |
| Saving a match — writing the dice and the card out as data and reading them back | `SAVE` |
| Box names and any text | the app's string table (D-001); the engine has ids, not names |
| Anything in `app/` or `e2e/` | `version()` and `data-engine-version` stay until the app uses a real engine export |

## Modules

ECB as in `DEV_APPROACH.md` §3.1, with **one responsibility per module**:

- **Entities are the things of the game and its rules.** A thing — a die, the set of five, a player's
  card — is an object that keeps its own state and guards its own invariants: a held die cannot take
  a new face; a filled box cannot be written again. A rule — what a roll scores, which boxes are
  legal, what bonus a Yacht earns — is a pure function over values.
- **A controller runs one use case**, holds only that use case's state, and decides nothing a rule
  decides. It asks the rules and tells the things.

**Folders are by purpose, not by role** (D-010). Each controller sits next to the entities it drives;
its ECB role is named here and in the module's header comment.

```
engine/src/
  rules/    boxes.ts, config.ts, RuleViolation.ts                    what the rules are
  random/   rng.ts, RandomDiceSource.ts                               where chance comes from
  dice/     Die.ts, DiceSet.ts, combinations.ts, DiceSource.ts, RollController.ts
  scoring/  scoring.ts, ScoringController.ts                          what a roll would score
  result/   Scorecard.ts, ResultController.ts                         one player's card
```

### Entities — things

| Module | Responsibility | Guards |
|---|---|---|
| `dice/Die.ts` | One die: its face (1…6), its colour (red, green, blue — §1), whether it is held. `hold()`, `release()`, `held`; `land(face, colour)` gives it a new face | a held die keeps its face and colour (§1, §2.1) — `land` on a held die is refused; a locked die — after the turn's last roll — refuses `hold` and `release` (§2.3) |
| `dice/DiceSet.ts` | The five dice of a turn: `get(i)` → `Die`, `values` (a `Roll` snapshot for the rules), `allHeld`, `lock()` | exactly five dice; `i` is a `DieIndex` (0…4) |
| `result/Scorecard.ts` | One player's card: a score or empty for each box of the mode, the Yacht and Color Yacht bonus counts; `write(box, score)`, `addYachtBonus()`, `addColorYachtBonus()`, `totals` (§4.5, §5.2), `isComplete` | a box is written once; only boxes of this mode exist |

### Entities — rules

| Module | Responsibility | Notes |
|---|---|---|
| `rules/boxes.ts` | The box ids and which section each is in | closed unions: `UpperBox`, `LowerBox`, `ColorBox`, `BoxId` |
| `rules/config.ts` | `RulesConfig` — the boxes of a mode and every point value; the presets `classicRules` and `colorRules` | §6.2: 25 / 30 / 40 / 50 / 35 / 15 / 35 / 63 / 100 / 100 live here and nowhere else. The mode is resolved once into this object (`DEV_APPROACH.md` §3.2, OCP) |
| `rules/RuleViolation.ts` | The error thrown when an action breaks a rule; names the rule | an `Error` with a closed union of rule codes |
| `dice/combinations.ts` | The canonical definitions of §3 over a `Roll`: value counts, colour counts, longest run, sum, Yacht, Full House, Flush, Color Full House, Color Yacht | a `Roll` is five `{ face, colour }` values — the bot can ask about dice it only imagines |
| `scoring/scoring.ts` | `scoreFor(box, roll, card, rules)`, `legalBoxes(roll, card, rules)` with the Joker (§4.4, §6.1–6.2), and `bonusesFor(box, roll, card, rules)` — the Yacht and Color Yacht bonuses a commit earns (§4.3, §5.1, §6.3) | reads the card, never writes it |
| `random/rng.ts` | The seeded generator: a stream of 32-bit integers from a seed, and a uniform integer in `0…n−1` (§The random generator) | integer arithmetic only; the uniform draw takes its raw 32-bit source as an argument, so G9 can feed it chosen values |

### Controllers — use cases

| Module | One use case | Holds | Refuses |
|---|---|---|---|
| `dice/RollController.ts` | **Roll the dice.** Roll 1 makes a new `DiceSet` of five dice; rolls 2 and 3 give a new face to every die not held; after the last roll the set is locked | the turn's `DiceSet` (none before roll 1) and the rolls used | a fourth roll; a roll with all five held (§2.2) |
| `scoring/ScoringController.ts` | **Show what the roll would score**: for the dice and a card, each legal box with its score — the list the scorecard shows (P-3) and the bot will weigh | nothing | — (changes nothing) |
| `result/ResultController.ts` | **Commit the turn**: check that the chosen box is legal, take its score and bonuses from the rules, write them into the card | the player's `Scorecard` | a box that is not legal — filled, or outside the Joker's set (§6.1) |

**Holding is not a controller's job.** It is a die's own state: `roll.dice.get(2).hold()`. The roll
controller only reads which dice are held. Nor are totals: they are the card's — `card.totals`.

### The seam

| Module | Role | Responsibility |
|---|---|---|
| `dice/DiceSource.ts` | interface | Where a new face comes from: `dieFor(roll, index)` — the face and colour at position `index` on roll `roll` (1…3) of this turn |
| `random/RandomDiceSource.ts` | Entity (implements the seam) | Free game and Battle: each call takes one uniform draw in `0…17` from the generator — face = draw mod 6 + 1, colour = ⌊draw / 6⌋ — so face and colour are independent and uniform (§1) |

`dieFor` takes the roll number and the die's position although `RandomDiceSource` does not need them:
Duplicate's scenario (§7.3) is exactly *the die at turn t, roll k, position i*, and it will plug in
as another `DiceSource` without changing `RollController`. The rolled dice are drawn in position
order 0…4, skipping held dice, so the same seed and the same holds always give the same dice.

## How it fits together

One turn, as the match flow and the screens will drive it:

```
const turn = new RollController(source)       // a new turn: no dice yet, 0 rolls
turn.roll()                                   // roll 1: a new set of five dice
turn.dice.get(2).hold()                       // holding is the die's own business
turn.dice.get(4).hold()
turn.roll()                                   // roll 2: the three dice not held
scoring.options(turn.dice.values, result.card)    // [{ box, score }] — legal boxes only
result.commit(box, turn.dice.values)          // score and bonuses into the card
result.card.totals                            // upper, bonus, lower, Yacht bonuses, grand
```

- **What cannot happen is not representable.** Before roll 1 there is no `DiceSet`, so there is
  nothing to hold and nothing to score — no check is needed for either.
- **Every refusable command has a query.** `turn.canRoll`, `die.canHold`, `scoring.options`
  (the legal boxes): the screen greys out a button from them; the bot never offers the move.
- **A command that breaks a rule throws** a `RuleViolation` naming the rule, and changes nothing. A
  correct caller never sees one; it exists so that a wrong caller fails loudly instead of corrupting
  a match.
- **The rules work on values.** `combinations`, `scoreFor`, `legalBoxes` and `bonusesFor` take a
  `Roll` snapshot, not the `DiceSet` — so the bot can evaluate thousands of imagined rolls without
  building dice objects.

## The random generator

**What it promises:**

1. **Repeatable.** The same seed gives the same sequence — on every run, in Node and in every
   browser engine. Only 32-bit integer operations (`+`, `^`, `>>>`, `<<`, `|0`, `Math.imul`), which
   ECMAScript defines exactly; no floating point, no `Math.exp`, no `Math.random`, no clock.
2. **Does not repeat itself.** No cycle anywhere near the length of a match: a whole match uses at
   most 17 turns × 3 rolls × 5 dice = 255 draws per player.
3. **Uniform.** Every face, and every face-and-colour pair, equally likely; consecutive dice
   independent of each other; neighbouring seeds (1, 2, 3 …) give unrelated games.

**The algorithm: `sfc32`** (Chris Doty-Humphrey's Small Fast Counting generator, from PractRand). Four
32-bit words of state, one of them a counter that guarantees a period of at least 2³² outputs — the
non-repetition promise is a property of the algorithm, not a hope. It passes PractRand and
TestU01's BigCrush, and it is integer-only. The 32-bit seed is spread over the state with SplitMix32
and the first outputs are discarded, so that simple seeds do not start in a weak state.

A uniform integer in `0…n−1` is drawn by **rejection**, not by `% n` alone: `2³²` is not divisible by
6 or 18, and plain modulo would make some faces very slightly more likely.

**Seed:** an integer in `0 … 2³²−1`; anything else is refused where the seed enters (`createRng`).

`BUILD-PLAN.md` §3.2 calls for "a small counter-based hash". `sfc32` is a counter-carrying stream, not
a hash with random access; the bot's keyed draws `hash(matchSeed, playerId, turn, …)` (§8.7) will
derive a stream seed by hashing the key, which needs no change here. §3.2 is updated to name the
algorithm when this step executes.

## Public surface

`@yacht/engine` exports: the things (`Die`, `DiceSet`, `Scorecard`), the value types (`BoxId` and
its sections, `RulesConfig`, `Face`, `DieColor`, `DieIndex`, `Roll`, `Totals`, `ScoreOption`), the
presets `classicRules` and `colorRules`, the three controllers, `DiceSource`, `RandomDiceSource`,
`createRng`, `uniformBelow` and `RuleViolation`. The rule functions — combinations, `scoreFor`, `legalBoxes`,
`bonusesFor` — are exported too: the bot needs them without a controller. `version()` stays.

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| where dice come from | `DiceSource` | a scripted source: a fixed list of dice handed out in order | turns and whole matches with dice chosen by hand — every combination, the Joker, the bonuses |
| randomness | `createRng(seed)` | not faked — a real generator with a fixed seed is cheap and pure (`DEV_APPROACH.md` §5) | `RandomDiceSource`, and the generator's own tests |

There is no boundary in this step: no storage, no clock, no browser. That is the point of the step.

## Decisions

- **One use case per controller; a thing's state lives on the thing.** Holding is the die's state,
  so `hold()` is the die's; the card's totals are the card's. An earlier draft gave
  `RollController` the holds and `ResultController` the totals — two responsibilities each.
- **Things are objects; rules are functions over values.** A die and a card guard their own
  invariants, so a wrong caller cannot break them whatever controller it goes through. The rules take
  a `Roll` value, so they are testable in microseconds and the bot can run them on imagined dice.
  Rejected: everything as plain immutable data with free functions — it scatters each thing's
  invariants across the functions that touch it. Its one advantage, saving and sending a position
  with no translation, is bought back in `SAVE` with a `toData` / `fromData` pair checked at the edge.
- **`ScoringController` and `ResultController` stay separate**, though both read the rules of §6.
  Scoring answers a question and changes nothing; result changes the card. The bot will use the
  first thousands of times per decision and the second once per turn.
- **Every die has a colour, in Classic too.** Classic ignores it (§5: Classic boxes ignore colour), and
  the screen does not show it. The alternative — colour present only in Color mode — puts an optional
  field in every die and a mode check in the dice source; one 18-sided draw per die needs neither.
- **One draw per die, in `0…17`.** Face and colour both uniform and independent (§1), one call to the
  generator, the same stream in Classic and Color.
- **`version()` stays** until the app uses a real engine export; removing it now would touch `app`
  and `e2e` for nothing.
- **Engine integration tests run in Node**, not jsdom — the controllers have nothing to do with a
  page. `PLAN.md` decides how the `integration` project gives them Node.

## Acceptance

What must be true when the step closes. Every expected number is worked out by hand from
`GAME-DESIGN.md` (with the section cited) or comes from an independent oracle — never from running
the code under test (`DEV_APPROACH.md` §4).

### Rules

| # | Promise | Proved by |
|---|---|---|
| R1 | Each combination of §3 is recognised exactly | a hand-picked roll per definition and its edge (Yacht is not a Full House; `{1,2,3,5,6}` has run 3; a flush is not a Color Full House) — and an **independent oracle**: over all 7,776 rolls of five dice, the counts of Yacht (6), Large Straight (240), Full House (300), Four of a Kind or better (156), Three of a Kind or better (1,656), Small Straight or better (1,200) equal the textbook counts |
| R2 | Each box scores per §4–5 | a worked roll per box, Classic and Color |
| R3 | Legal boxes and the Joker hold per §4.4, §6.1 | the three Joker cases, with Yacht = 50 and Yacht = 0, Classic and Color |
| R4 | Commit and bonuses per §4.3, §5.1, §6.3 | Yacht bonus +100 per repeat with Yacht = 50, none with 0; Color Yacht +100 on top, both when scored into Yacht and on a repeat |
| R5 | Totals per §4.5, §5.2 | upper bonus at 63 and not at 62; a perfect card without bonuses is 375 (Classic) and 495 (Color) |
| R6 | Point values come from the config | a config with Full House = 30 scores 30 (§10.3, *configurability*) |

### Controllers

| # | Promise | Proved by |
|---|---|---|
| C1 | A whole Classic match and a whole Color match can be played through the controllers alone | scripted dice for every turn; the final totals equal the totals worked out by hand |
| C2 | Every illegal action is refused and changes nothing | one test each (layer 3): a fourth roll; a roll with all five held; `hold` or `release` after the last roll; `land` on a held die; writing a filled box; committing a box outside the legal set, with and without the Joker |
| C3 | Holds work per §2: a held die keeps its face and colour through a roll, a released die is rolled again, nothing can be held after the third roll | unit tests on `Die` and `DiceSet`; a scripted turn through `RollController` |
| C4 | With `RandomDiceSource`, the same seed and the same holds give the same turn | two turns from one seed, compared die by die |

### The random generator

| # | Promise | Proved by |
|---|---|---|
| G1 | Same seed, same sequence | the first 1,000 outputs for one seed, twice, equal; and a **known-answer vector** — the first outputs for fixed seeds from an independent implementation of `sfc32` (written separately, cited in the test) — so a change to the algorithm cannot pass |
| G2 | Different seeds, different sequences | seeds 0…9,999: the first 4 outputs of each are pairwise different |
| G3 | No repetition | the first 1,000 outputs of a seed contain no cycle — no period of 1…999; and a whole match's worth of dice from consecutive seeds never repeats a seed's game |
| G4 | Faces uniform | 600,000 dice from one seed: χ² over 6 faces below the 0.1% critical value (df 5: 20.52) |
| G5 | Face and colour uniform and independent | 1,800,000 dice: χ² over 18 face-colour pairs below 40.79 (df 17) |
| G6 | Consecutive dice independent | χ² over 36 pairs (die, next die) below 66.62 (df 35) |
| G7 | Neighbouring seeds unrelated | the first die of seeds 0…59,999: χ² over 6 faces below 20.52 |
| G8 | The seed is checked | a negative, fractional or ≥ 2³² seed is refused (layer 3) |
| G9 | No modulo bias | fed a scripted stream of raw 32-bit values, the uniform draw in `0…5` discards a value from the incomplete top block (≥ 4,294,967,292) and uses the next one. χ² cannot see this bias — about 10⁻⁹ — so it is tested on the contract directly |

The χ² tests use fixed seeds, so they are deterministic — they never fail by chance; a failure means
the generator or the dice mapping changed. A thought-through threshold (0.1%) rather than a
pasted-in number: a correct generator passes, a biased one (a broken colour mapping, a weak
seeding, a stuck bit) fails.

**On "non-repetition".** Equal *values* are expected and correct — a die shows 6 often, and even
32-bit outputs of a perfect generator coincide by chance after about 65,000 draws. What must not
happen is a *cycle*: the sequence coming back on itself. G3 tests that.

### The gate

`npm run verify` passes, with the new tests in `unit` and `integration`. Before the step closes the
gate is broken on purpose — Full House scoring 26, the Joker check skipped, the upper bonus at 64, a
held die rerolled, `% 6` instead of rejection, one constant of `sfc32` changed — and only the tests
of that rule must go red. Mutation testing (StrykerJS) runs on `scoring.ts`, `Scorecard.ts` and
`rng.ts`; it is configured in this step.

## Open questions

1. ~~**"Result controller."**~~ Answered: one player's scorecard — scores, bonuses, totals. The match
   result (winner, ties, places) is `MATCH`.
2. ~~**Step size.**~~ Answered: one step, as designed.
