# 004-bot-core — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Where this step sits

The bots' mechanics come before any screen (the user: "first all the mechanics, then the face").
`BOT-CORE`, `SIM` and `BOT-CHARACTER` are too big for one step each, so they go in this order:

| Step | Capability | What |
|---|---|---|
| **004-bot-core** (this) | `BOT-CORE` | The bot decides and plays: box value, hold evaluation, horizon, profile — **Classic** in full; Color at horizon 0 |
| 005-bot-color | `BOT-CORE` | Color at horizons 1 and 2: the second level chosen by measurement on a phone (R2) |
| 006-sim | `SIM` | The simulator workspace; `Reserve` and `UpperTable` computed by simulating the Magister (§10.1); reports (§10.2) |
| 007-bot-table | `BOT-CORE` | Standings (§8.7): opponents in `BotView` — in Duplicate as before turn t — projection, dynamic risk, closing out |
| 008-bot-character | `BOT-CHARACTER` | Randomness layers 1–3, mood, quirks, explainability (§8.8–8.9); the cross-engine replay (R1) |
| 009-calibration | `SIM` | The seven profiles calibrated to §10.3 |

Each later step gets its own design; this table is the intended order, not a commitment. The
durable record is `DECISIONS.md` D-011.

## Goal

A bot that decides and plays, in `engine/`, with no interface: given what it may see, it chooses
which dice to hold or which box to score, by the one evaluation model of `GAME-DESIGN.md`
§8.3–8.5, with its character coming only from its profile. We know it works when each part of the
model gives the values worked out by hand or by an independent oracle, every profile plays whole
Classic matches through the controllers with only legal moves, the same view always gives the same
decision, a stronger horizon scores more than a weaker one, and a bot's play in Duplicate does not
depend on how the person played — under `npm run verify`.

**Capability:** `BOT-CORE` (`BUILD-PLAN.md` §4) — the first part.
**Governing sections:** `GAME-DESIGN.md` §8.1–8.6, §8.10, §9.1.

## Not in this step

| Deferred | To |
|---|---|
| Hold evaluation at horizons 1 and 2 in Color (`E_1` over 18 faces, `E_2`) | 005-bot-color |
| The real `Reserve` and `UpperTable` — this step ships rough starting estimates (§10.1 "starting values are rough estimates") | 006-sim |
| Opponents' cards, `tableAwareness`, dynamic risk, closing out | 007-bot-table |
| Temperature, mood, quirks, `Decision.reason`, the bot's random stream | 008-bot-character |
| The bot in a Web Worker | `APP-MATCH` |

## Principles for this step

The same as step 003: one use case per controller, questions about a thing asked of the thing, rules
as pure functions, no pass-through controllers. And from `GAME-DESIGN.md` §8.1: **one evaluation,
different perception** — the profile changes what the bot sees and wants, never the model; and
**fairness is structural** — the bot is handed a `BotView`, never the match.

## Modules

New folder `engine/src/bot/`; one interface added in `result/`.

### Entities — things

| Module | Responsibility | Guards |
|---|---|---|
| `bot/Bot.ts` | **One opponent in a match**: its profile resolved for the rules (base + mode overrides), its tables; `decide(view): Decision` | every parameter within its §8.6 range; a horizon this step can evaluate (Color: 0 until step 005) |

### Entities — rules

| Module | Responsibility |
|---|---|
| `bot/profile.ts` | The profile (§8.6, the parameters this step uses: `horizon`, `reserveW`, `bonusW`, `risk`, `boxW`, `colorAwareness`, `impatience`, `stopValue`, `tieBreak`) and its resolution for a rules mode |
| `bot/roster.ts` | The seven starting profiles of §9.1 — data |
| `bot/tables.ts` | `BotTables` — `reserve(box, turnsLeft)`, `pBonus(openUpper, upperTotal)` — and `startingTables(rules)`, the rough estimates below |
| `bot/BotView.ts` | **What the bot may see**: the rules, the dice, the rolls used, its own card (read-only), the turns left. `viewFor(match, rolls)` builds it. Nothing else — no seed, no supply, no other card |
| `bot/value.ts` | `V(b, d)` of §8.3: weighted score, bonus effect, extra, minus weighted reserve |
| `bot/outcomes.ts` | The outcomes of rerolling k dice — multisets with their probabilities — computed once per k |
| `bot/expectation.ts` | `E_0`, `E_1`, `E_2` of §8.4 over all masks, each mask with its mean μ and spread σ; the criterion `μ + λσ` |
| `bot/naiveHold.ts` | Horizon 0 (§8.5): the target box and the dice that contribute to it, per the table |
| `bot/Decision.ts` | The decision: `hold(mask)` or `score(box)`, its value, the next three alternatives |
| `result/CardView.ts` | A card that can be read, not written: `rules`, `score(box)`, bonus counts, `filled`, `totals`. `Scorecard` implements it; the scoring rules and the bot take it |

### Controllers — use cases

| Module | One use case | Holds | Commands | Queries |
|---|---|---|---|---|
| `bot/BotTurnController.ts` (new) | **Play the bot's next action in the turn that is due**: if no turn is open, begin it and roll; otherwise build the view, ask the bot, and either hold its mask and roll, or finish into its box | nothing — the turn is `TurnController`'s | `step(bot)` → what it did, with the decision | — |
| `match/TurnController.ts` (003, unchanged) | Play the turn that is due | | | |

**One new controller with one command.** `step` rather than "play the whole turn": the screen will
show the bot's turn action by action, and the simulator just calls `step` until it scores. Deciding
is not a controller — it is the bot's own question (`bot.decide(view)`); building the view is a
rule (`viewFor`).

## How it fits together

```
const bot = new Bot(roster.magister, classicRules, startingTables(classicRules))
const bots = new BotTurnController(match, turns)

while (!match.isOver) {
  if (match.onTurn.kind === 'human') { /* the person's turn, as in 003 */ }
  else while (bots.step(bot).kind !== 'scored') {}     // begin+roll, hold+roll…, score
}
```

`step(bot)`:
1. no open turn → `turns.begin()`, `roll()` → `{ kind: 'rolled', dice }`;
2. otherwise `bot.decide(viewFor(match, turns.turn))`:
   - `hold(mask)` → hold exactly those dice, release the rest, `roll()` → `{ kind: 'rolled', dice, decision }`;
   - `score(box)` → `turns.finish(box)` → `{ kind: 'scored', box, decision }`.

Refused: `step` when the seat on turn is a person (`notBot`, a new rule code) or the match is over
(`matchOver`).

### The decision (`Bot.decide`)

With `r = 3 − rollsUsed` rolls left:

- **Horizon 2** — `E_2` when `r = 2`, `E_1` when `r = 1`; **horizon 1** — `E_1` whenever `r ≥ 1`;
  **horizon 0** — the naive hold. With `r = 0`, `score(argmax V)`.
- The options are the 32 masks; "hold all five" is "score now", worth `E_0(d) + impatience`. Masks
  that hold the same multiset of faces are one option (the lowest mask stands for them).
- The chosen option has the highest `U = μ + λσ`; on equal `U`, "score now" first, then the lower
  mask; between boxes of equal `V`, the profile's `tieBreak`.
- Inside the search a position is worth the **mean** μ of the mask chosen there (by `U`).
- `E_0(d) = max V(b, d)` over `legalBoxes`. `E_1` is cached for all 252 multisets within a
  decision, so `E_2` costs ≈ 0.4M look-ups (§8.4).
- Only `+ − × /` and `Math.sqrt` — all exactly rounded by IEEE 754, so the same in every engine.
  No `exp` or `pow` until step 008.

### `V(b, d)` (§8.3)

```
w[b]  = boxW[b] × (colorAwareness if b is a colour box, else 1)
V     = w[b] × score(b, d)
      + bonusW × upperBonus.points × (P_bonus(after) − P_bonus(before))     only for an upper box
      + extra(b, d)                    the Yacht / Color Yacht bonus points this scoring earns
      − reserveW × (colorAwareness if colour box) × reserve(b, turnsLeft)
```

`turnsLeft` counts the current turn: `N − round + 1`, so on the last turn it is 1 and the reserve
is 0 (§8.3). Point values and the bonus threshold come from the rules config.

### Starting tables (rough, replaced in 006)

- `reserve(b, n)`: 0 at `n = 1`. Otherwise — fixed-value boxes: `value × (1 − (1 − p_b)^(n − 1))`
  with `p_b` from §12 (Full House 0.35, Small Straight 0.59, Large Straight 0.25, Yacht 0.046,
  Flush of a colour 0.10, Color Full House 0.30); sum boxes: a constant — face f: `2.11 f`, Three of
  a Kind 15, Four of a Kind 6, Chance 22. `(1 − p)^k` by repeated multiplication — no `pow`.
- `pBonus(open, total)`: 1 at `total ≥ 63`; 0 if even five of every open face cannot reach 63;
  otherwise `clamp(0.5 + (total + Σ_open 3f − 63) / 20, 0, 1)` — par is three of each face.

They are deliberately crude: good enough for a bot to play sensibly, and the seam for the real ones.

## Decisions

- **Bot is a thing, `decide` its question.** In 008 it gains this match's mood and random stream —
  match-scoped state — so it is an object now, not a loose function.
- **`BotView` holds a `CardView`**, the read-only side of `Scorecard`; the bot cannot write a card.
  The scoring rules take `CardView` too (they only read).
- **Classic first, Color's search in 005.** `E_1` over 18 faces is ≈ 69k outcomes per decision and
  `E_2` is infeasible exactly (§8.4); that is risk R2 and needs a measurement on a phone, which is a
  step of its own. Here a Color bot plays at horizon 0, and `V` and the naive hold cover the colour
  boxes in full.
- **`tieBreak`** is a box order or `lowestReserve`. §9.1 gives orders with "…": the boxes named come
  first, the rest follow in scorecard order.
- **The roster ships now with §9.1's starting values**; parameters of later steps (temperature,
  mood, quirks, `tableAwareness`) join the profile type when their step comes.

## Acceptance

| # | Promise | Proved by |
|---|---|---|
| B1 | `V(b, d)` per §8.3 | hand-worked cases with injected tables: weight, bonus effect up and down, Yacht and Color Yacht extra, reserve, `colorAwareness`, a zero |
| B2 | Reroll outcomes | counts 1, 6, 21, 56, 126, 252 for k = 0…5; probabilities sum to 1; k = 2 by hand |
| B3 | `E_r` per §8.4 | positions with one empty box worked by hand (four of a kind, Yacht open: `E_1 = 50/6`, `E_2 = 50 × 11/36`); richer positions against an independent Python oracle |
| B4 | Risk: `μ + λσ` | a position where a safe mask and a long shot are close: λ < 0 and λ > 0 choose differently, λ = 0 the higher mean |
| B5 | Horizon | horizon 1 with two rolls left uses `E_1`; horizon 0 holds the contributing dice of each row of the §8.5 table, scores at `stopValue` |
| B6 | `impatience`, `tieBreak` | impatience flips a close call to "score now"; equal values go by the profile's order |
| B7 | Legal play | every roster profile plays whole Classic matches (and Color at horizon 0) through `BotTurnController`: no `RuleViolation`, cards complete, Joker respected |
| B8 | Fairness | in Duplicate, the bot's every decision is the same whatever the person does in the same match |
| B9 | Determinism | the same view gives the same decision; a bot match replays from its seed |
| B10 | Sense | the model bot beats the rookie: the Magister (horizon 1) averages more than Timmy over the same 50 seeds. Horizon 2 against 1 is **measured, not asserted** (1,000 seeds, recorded in `STATE.md`): with the rough tables the deeper search is no better; with V = the score it is (+4.5 ± 1.5). The ordering of strengths is calibration's (§10.3, step 009, real tables). The time of a horizon-2 decision is measured (budget 100 ms, §8.10) |

Breaks before close: the reserve sign flipped; σ ignored; the Joker forgotten in `E_0` (taking
`rules.boxes` instead of `legalBoxes`); a held die rerolled when the outcomes are enumerated.

## Questions answered

1. **Risk inside `E_2`** — the mean μ of the mask the bot would choose; revisit during calibration
   (009). Written into `GAME-DESIGN.md` §8.4 as a proposal; §13 q.10.
2. **The starting tables** — as above, until step 006.
3. **The scope** — Classic in full, Color at horizon 0; Color's search in 005.

Filled while answering: `impatience` at horizon 0 — the naive hold scores when
`V(target) + impatience ≥ stopValue` (`GAME-DESIGN.md` §8.5, proposal); the "hold everything"
option is worth `E_0(d) + impatience` only at the decision itself, not inside the search.
