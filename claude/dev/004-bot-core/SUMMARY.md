# 004-bot-core — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`; e2e on port 5174 — Windows had reserved
4173, see `STATE.md` *Gate*)  ·  **Commits:** the one commit named `004-bot-core`
**Capability advanced:** `BOT-CORE` — status in `BUILD-PLAN.md` §4 updated to: Classic done, Color at
horizon 0; Color's search is step 005, the standings step 007.

## What shipped

All in `engine/src/`, no UI:

- **`bot/Bot.ts`** — one opponent in a match: its profile resolved for the rules, its tables;
  `decide(view)` → a `Decision` (`hold(mask)` or `score(box)`, its value, the next three
  alternatives). Guards the §8.6 ranges; refuses a horizon above 0 in Color until step 005, and a
  view under other rules.
- **`bot/value.ts`** — `V(b, d)` of §8.3: weighted score, upper-bonus effect, Yacht / Color Yacht
  extra, minus the weighted reserve; `colorAwareness` weighs a colour box's value and reserve.
- **`bot/outcomes.ts`** — the 252 multisets of five dice (and of fewer) with their probabilities,
  each multiset one number (`encode` / `decode`); `outcomes(k)` cached, `enumerate(k)` not.
- **`bot/expectation.ts`** — `holdOptions`: for each distinct hold, μ and σ of what the rolls left
  bring (`E_1`, `E_2` of §8.4); inside `E_2` the next hold is chosen by `μ + λσ` and worth its μ.
- **`bot/naiveHold.ts`** — horizon 0 (§8.5): the dice that contribute to the target box.
- **`bot/profile.ts`, `bot/roster.ts`** — the profile (this step's parameters) with per-mode
  overrides; the seven §9.1 profiles as data. **`bot/tables.ts`** — `BotTables` (`reserve`,
  `pBonus`) and `startingTables(rules)`, rough estimates until the simulator (006).
- **`bot/BotView.ts`** — what the bot may see: rules, dice, rolls used, its own card read-only,
  turns left; `viewFor(match, rolls)`. **`result/CardView.ts`** — the read-only card; `Scorecard`
  implements it and the scoring rules take it.
- **`bot/BotTurnController.ts`** — the one new controller: `step(bot)` plays the bot's next action
  (begin and roll; or hold and roll; or score). New rule code `notBot`.
- Exports in `engine/src/index.ts`. Tests: 88 unit, 16 engine integration new; a Python oracle for
  `E_r` (`test/unit/bot/expectation_oracle.py`).

Written into `GAME-DESIGN.md` on the user's answers: inside `E_2` a position is worth the μ of the
mask chosen there (§8.4, revisit in calibration, §13 q.10); `impatience` also counts at horizon 0
(§8.5, proposal). `DECISIONS.md` D-011: the bots' mechanics before any screen, steps 004–009.

## Deviations from the design

- **B10 weakened.** "Horizon 2 > 1 > 0 over 200 seeds" does not hold with the rough tables
  (Magister h2 − h1 = −3.2 ± 1.9 over 1,000 seeds); with V = the score it does (+4.5 ± 1.5), so the
  search is right and the tables mislead it. `verify` asserts the Magister (h1) beats Timmy over 50
  seeds; the order of the horizons is calibration's (009).
- **Joker tests for the bot added** — none of the planned tests had a Joker position, so the break
  "Joker forgotten" would have passed.
- **Code changed on the mutation report** (behaviour unchanged): `enumerate` exported, so its tests
  run the computation rather than a module cache; the option order in `Bot.decide` without a
  redundant mask tie-break; a redundant ternary out of `naiveHold`.

## What this step proved

- `V` matches hand-worked cases for weight, bonus effect up and down, extra, reserve and
  `colorAwareness` (B1); the outcomes count 1, 6, 21, 56, 126, 252 and their probabilities sum to 1
  (B2); `E_1`, `E_2` match hand values and an independent Python oracle to 1e-9 (B3).
- Risk: λ < 0, 0, > 0 choose differently where a safe hold and a long shot are close (B4); horizon
  1 and 2 give `E_1` and `E_2`; horizon 0 holds what contributes, per row of §8.5, and scores at
  `stopValue` (B5); `impatience` and `tieBreak` decide close and equal calls (B6).
- Every roster profile plays whole Classic matches, and Color at horizon 0, through
  `BotTurnController` with no `RuleViolation` and the Joker respected (B7). In Duplicate the bot's
  decisions do not depend on the person's play (B8). The same view gives the same decision and a
  bot match replays from its seed (B9). The Magister (h1) beats Timmy over 50 seeds (B10).
- A horizon-2 decision with every box open takes ≈ 17 ms median in Node (budget 100 ms, §8.10).
- Mutation: `bot/` 97.7%, the 14 survivors explained (5 messages, 9 equivalent). Each of the four
  planned breaks reddens the tests of its promise and nothing else (`STATE.md`, Breaks).

## Deferred

- Color's search (horizon 1–2 in Color, colours in the outcomes) — step 005.
- Real `reserve` and `pBonus` tables from the simulator — 006, 007; the bots' strengths, the
  horizons' order and Mrs. Pemberton's level — calibration, 009.
- The standings (`tableAwareness`, dynamic risk) — 007; temperature, mood, quirks — 008.
- The bot's own randomness and its `PURPOSE` in `deriveSeed` — with temperature, 008.

## For the next step

- Lift the guard in `Bot`'s constructor for Color, and make `expectation.ts` colour-aware:
  `rollOf` builds Classic dice (colour 0), and a multiset of faces no longer describes a Color roll.
  The oracle (`expectation_oracle.py`) is the place to check the new search first.
- Tables are injected (`BotTables`): the simulator's tables replace `startingTables` without
  touching `V` or the search.
