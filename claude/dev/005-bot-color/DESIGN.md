# 005-bot-color — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The bot evaluates holds in Color at horizons 1 and 2 by the same model as in Classic — **exactly**,
with no approximation — and every roster profile plays whole Color matches at its own horizon. We
know it works when the Color values match hand-worked positions and an independent oracle, the
Classic values of step 004 are unchanged on the new search, every profile plays whole Color matches
legally and fairly, and the time of a horizon-2 Color decision is measured — under `npm run verify`.

**Capability:** `BOT-CORE` (`BUILD-PLAN.md` §4) — the second part.  ·  **Governing sections:**
`GAME-DESIGN.md` §1, §5, §8.4, §8.5, §8.10.

## The finding that shapes the step

§8.4 ruled out an exact `E_2` in Color: enumerating the outcomes of every hold from every one of the
26,334 positions costs 26,334 × 69k. But the dice are independent, so rolling `k` dice is rolling one
die and then `k − 1`. For a multiset `K` of kept dice:

```
EV(K) = f(K)                               when K has five dice
EV(K) = (1/n) × Σ over symbols x  EV(K + x)  otherwise          (n = 6 in Classic, 18 in Color)
```

The kept multisets of up to five dice number 462 in Classic and 33,649 in Color; each needs `n`
look-ups. The same recursion over `f²` gives the second moment, so σ comes along. A throwaway spike
in Node: both levels of an exact Color `E_2`, with σ and the choice by `μ + λσ`, in ≈ 17 ms on this
PC. The user chose the exact search over §8.4's two approximations (factorization, an upper bound;
sampling) — `DECISIONS.md` D-012 — and a measurement in Node for now; the browser and the phone are
measured when the bot runs in its worker (`APP-MATCH`).

## Not in this step

| Deferred | To |
|---|---|
| Timing in a browser and on a phone (R2's last check) | `APP-MATCH`, with the bot in a Web Worker |
| Real `Reserve` and `UpperTable` — Color reads the rough starting tables, as Classic does | 006-sim |
| Opponents' cards, standings | 007-bot-table |
| Randomness, mood, quirks | 008-bot-character |

## Principles for this step

From step 004: one evaluation, different perception; fairness by what the bot receives. And from
`DEV_APPROACH.md` §3.4 — **redesign, do not bolt on**: had Color been known from the start, there
would be one search over "the dice space" of a mode, not a Classic search and a Color one. So
Classic moves onto the new search too, and `outcomes.ts` goes.

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `bot/diceSpace.ts` (new) | Entity (rule) | **The multisets of up to five dice over a mode's symbols**, each with a dense index: Classic's symbols are the 6 faces, Color's the 18 face–colour pairs. For each index: its size, the index after adding a symbol, and for a five-dice one its roll and its sub-multisets (the whole first, then fewer). A roll and a hold mask → the index of the held dice | Built once per mode (`spaceFor(mode)`, cached); `buildSpace(symbols)` uncached, for tests — the lesson of 004's `outcomes` cache |
| `bot/expectation.ts` (rewritten) | Entity (rule) | `E_1`, `E_2` of §8.4 over a dice space: μ and σ of every hold of the current dice, by the recursion above | Replaces outcome enumeration; same contract as in 004 — options in mask order, one per distinct held multiset |
| `bot/scoreNow.ts` (new) | Entity (rule) | `E_0` for every five-dice multiset of a space: the best `V` over the legal boxes | Exact, and cheap in Color — see below |
| `bot/Bot.ts` (changed) | Entity (thing) | As in 004; resolves its mode's dice space once, and no longer refuses a horizon in Color | |
| `bot/outcomes.ts` | — | **Removed**: the recursion needs no outcome list | its tests become the dice space's |

### `E_0` over 26,334 multisets (`scoreNow`)

Computing `max V` directly for every Color multiset is 26,334 × up to 17 boxes. §5 makes it
smaller, exactly: the Classic boxes ignore colour and the colour boxes ignore values. So, for a roll
that is not a Yacht, the legal boxes are the empty ones and

```
E_0(d) = max( best value box for d's faces    — one of 252 face multisets,
              best colour box for d's colours — one of 21 colour multisets )
```

A Yacht (6 faces × 21 colourings in Color) is valued directly: the Joker narrows the legal boxes,
and a Color Yacht earns its bonus. `scoreNow` takes `V` as a function, so a test can compare the
table with the direct `max V` over `legalBoxes` for every multiset.

### The search (`expectation.ts`)

For a function `f` on five-dice multisets, one **level** gives `EV` and `EV2` for every kept
multiset, smallest last, in one fixed symbol order; σ = √max(0, EV2 − EV²). Then:

- one roll left: the options are the holds of the current dice, valued by the level over `E_0`;
- two rolls left: `E_1(o)` for every five-dice `o` is the **μ** of the hold chosen there by
  `μ + λσ` (§8.4; the first in sub-multiset order on a tie), and the options are valued by the
  level over `E_1`;
- "hold all five" is `E_0`, σ = 0, as before.

Only `+ − × /` and `Math.sqrt`, summed in one fixed order: the same in every engine (§8.7).

## Public surface

No change to `engine/src/index.ts`: the search and the dice space are the bot's own. `Bot`
accepts Color at horizons 1 and 2.

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| `E_0` for the search | a `Float64Array` over five-dice indexes (`scoreNow`'s output) | built by hand in a test: `V` = the score of the open boxes | the search alone, against hand values and the oracle |
| `V` for `scoreNow` | `(box, roll) => number` | `boxValue` with a test context, or the plain score | the table against the direct `max V` |
| tables | `BotTables` (004) | the zero tables of 004's tests | unchanged |

## Decisions

- **Exact, not approximate** (D-012). Factorizing `E_1` gives an upper bound that misjudges holds
  where faces and colours trade off — the very positions Color adds; sampling adds noise and a
  random stream to a decision that needs none.
- **One search for both modes.** Classic and Color differ only in the symbols of the dice space —
  the mode is resolved once, when the bot is made (`DEV_APPROACH.md` §3.2).
- **The symbol order** — Classic: face 1…6; Color: (face − 1) × 3 + colour, so face first, then red,
  green, blue (§1). A five-dice roll is built ascending by symbol.
- **σ from the second moment.** Exact up to rounding; the clamp at 0 keeps a rounding error from
  making √ of a negative.

## Acceptance

| # | Promise | Proved by |
|---|---|---|
| C1 | The dice space | sizes 1, 6, 21, 56, 126, 252 (Classic) and 1, 18, 171, 1,140, 5,985, 26,334 (Color) for 0…5 dice; adding two symbols in either order reaches the same index; a five-dice multiset has Π(cᵢ + 1) sub-multisets, itself first; a hold mask on a roll gives the multiset of the held dice — colours count in Color, not in Classic |
| C2 | `E_0` per multiset | the table equals the direct `max V` over `legalBoxes` for **every** Color multiset, on cards: empty; Yacht 50 (Joker, Color Yacht); Yacht 0; colour boxes partly filled; `colorAwareness` 0.3 |
| C3 | `E_r` in Color | by hand — only Red Flush open, four reds held: `E_1 = 35/3`, σ = 35·√2/3; `E_2 = 35 × 5/9`; against the oracle — `E_1` of every hold and `E_2` of the holds that reroll up to two dice, on positions mixing value and colour boxes, λ = 0 and ≠ 0; **colour-blind** — with the colour boxes written, a Color position gives the Classic values of the same faces |
| C4 | Classic unchanged | every 004 test of `E_r`, the decision and whole matches passes on the new search |
| C5 | The bot plays Color | every roster profile at its Color horizon plays a whole Color match in Battle (solo adds nothing until the bot sees opponents, 007; a horizon-2 Color match takes ≈ 0.45 s): no `RuleViolation`, cards complete; Duplicate in Color: the bot's steps do not depend on the person; a Color match replays from its seed |
| C6 | Time, measured | a horizon-2 Color decision with every box open, and the one-time build of the Color space — median in Node, in `STATE.md`; Classic's 17 ms not worse |

Breaks before close: a symbol left out when a die is added (`expectation.ts`); the Color space
without colours (`diceSpace.ts`); Yachts valued by the factorized rule (`scoreNow.ts`); a position
inside `E_2` worth its `μ + λσ` instead of its μ (`expectation.ts`).

## Open questions

None — the two the step opened were answered by the user (exact search; Node measurement now).
