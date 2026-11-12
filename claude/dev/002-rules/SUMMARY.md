# 002-rules — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`)  ·  **Commits:** the one commit named `002-rules`
**Capability advanced:** `RULES` — status in `BUILD-PLAN.md` §4 updated to: done. `MATCH` — in
progress (a turn's rolls and holds).

## What shipped

All in `engine/src/`, folders by purpose (D-010):

- **`rules/`** — box ids and sections; `RulesConfig` with `classicRules` and `colorRules`, the only
  home of point values; `RuleViolation` with a closed set of rule codes.
- **`random/`** — `createRng(seed)`: `sfc32` seeded through SplitMix32, integer-only; `uniformBelow`
  by rejection; `RandomDiceSource` — one draw in 0…17 per die, face and colour independent.
- **`dice/`** — `Die` (face, colour, held; refuses a new face while held, and hold/release once
  locked), `DiceSet` (five dice, `values`, `allHeld`, `lock`), the §3 combinations over a `Roll`
  value, the `DiceSource` seam (`dieFor(roll, index)`), and **`RollController`** — rolls only.
- **`scoring/`** — `scoreFor`, `legalBoxes` with the Joker, `bonusesFor`; **`ScoringController`** —
  each legal box with its score.
- **`result/`** — `Scorecard` (write once, bonus counts, `totals`, `isComplete`) and
  **`ResultController`** — commits a turn: legality, score, bonuses.

Tests: 93 unit, 25 integration (both in Node), including two whole matches played through the
controllers and 10,000 random matches per mode. `npm run mutation` (StrykerJS) added.

## Deviations from the design

- Holding moved to the die and totals to the card during design review, before any code — the
  design was rewritten, not patched (see `DESIGN.md` §Decisions).
- Card built before scoring, since scoring reads it. The integration project split into
  `integration` (Node) and `integration-dom` (jsdom).

## What this step proved

- Every box of Classic and Color scores per `GAME-DESIGN.md` §4–5; the Joker's three cases and the
  Yacht and Color Yacht bonuses hold per §4.3–4.4, §5.1, §6.1–6.3; totals per §4.5 and §5.2,
  perfect cards 375 and 495.
- The §3 combinations agree with the textbook counts over all 7,776 rolls.
- A Classic match (414) and a Color match (734), worked out by hand, play through the three
  controllers to exactly those totals; 20,000 random legal matches end complete and consistent.
- Every illegal action is refused with its rule code and changes nothing.
- The generator matches an independent implementation, repeats per seed, has no period below
  1,000, gives different games for seeds 0…9,999, and passes χ² at 0.1% for faces, face-colour
  pairs, consecutive pairs and neighbouring seeds. Rejection sampling is tested on its contract.
- Each rule's tests go red when that rule is broken, and only they (`STATE.md`, Breaks).

## Deferred

Players, turn order, modes, Duplicate's scenario, ties — `MATCH`. The bot's keyed randomness and the
cross-engine replay — `BOT-CORE`. `toData` / `fromData` for the dice and the card — `SAVE`. The
app does not use the engine yet; `version()` stays until it does.

## For the next step

- A turn is `new RollController(source)`; dice are held through `turn.dice.get(i).hold()`;
  `ScoringController.options` gives the legal boxes; `ResultController.commit` writes the turn.
- Duplicate plugs in as another `DiceSource`; its `dieFor(roll, index)` already carries the
  coordinates it needs.
