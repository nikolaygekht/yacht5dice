# Yacht Dice Game — Game Specification

Rules, scoring, game modes and the logic of computer opponents.

---

## 0. About this document

### 0.1 Sources and what was taken from them

The three local sources live in `archive/` at the repository root, which is kept out of git.

| Source | What was taken |
|--------|----------------|
| `ea.md` | Scoring model (Classic, 17-box Color), canonical combination definitions. The reference game's opponent logic is **an example only**: what makes for interesting games and distinct opponents, and what not to repeat (§11). |
| `yahtzee.md` | Probability reference, Yatzy, the original Color mode variant (Appendix B). |
| `task.md` | Requirements for our own opponent logic. |
| [Wikipedia: Yacht (dice game)](https://en.wikipedia.org/wiki/Yacht_(dice_game)) | History and related games (Appendix C). |

### 0.2 Notation

- `dice` — 5 dice; each die has `value ∈ 1..6` and (in Color mode) `color ∈ {red, green, blue}`.
- `card[box]` — the value of a scorecard box; `empty` — the box is not filled.
- **Box** — a row of the scorecard (Aces, Full House, …).
- **[proposal]** — a value or rule not found in the sources; to be tuned in playtesting or
  confirmed.
- This is **opponent logic** (a bot), not "AI": a function of the game state and the match
  seed.

---

## 1. Equipment and dice model

- **5 six-sided dice**, faces 1–6.
- In **Color mode** each die also has a **color**: red, green, blue (3 colors).
- Value and color are rolled **independently and uniformly** — in effect an 18-sided die
  (6 values × 3 colors), each "face" with probability 1/18.
- A held die keeps **both its value and its color**.
- Color indices for deterministic tie-breaks: `red = 0`, `green = 1`, `blue = 2`.
- Each player has their own scorecard:

| Mode    | Boxes | Turns per match |
|---------|-------|-----------------|
| Classic | 13    | 13              |
| Color   | 17    | 17              |

- Players: **1..4** **[proposal]**, each a human or a bot.

---

## 2. Rolling rules (turn structure)

### 2.1 Sequence

1. **Roll 1** — all 5 dice are rolled. Before the first roll the player can neither hold dice
   nor score.
2. **Roll 2 (optional)** — the player marks any subset of dice as held; the rest are
   rerolled.
3. **Roll 3 (optional)** — a subset to hold is chosen again. Holds from the previous roll
   **can be released**.
4. **Score** — the player **must** record the result in exactly one empty box. If the dice do
   not meet the box's requirement, **0** is recorded.

### 2.2 Clarifications

- At most **3 rolls** per turn. The player may score after any roll.
- If all 5 dice are held, the roll button is disabled **[proposal]**.
- Each box is filled **exactly once** per match → a match lasts as many turns as there are
  boxes on the card.
- Players take turns in a fixed order. The match ends when everyone has filled every box.
  The highest **Grand total** wins.
- Tie: equal Grand totals **share a place**, and the places after it are skipped — two tied
  for first, then third (1, 1, 3). No tie-break.

### 2.3 Turn state model

```
TurnState {
  dice[5]     : { value: 1..6, color?: 0..2 }
  held[5]     : bool
  rollsUsed   : 0..3
}

roll(state):
  require state.rollsUsed < 3
  require state.rollsUsed == 0 or any(not held)
  for i in 0..4:
    if state.rollsUsed == 0 or not state.held[i]:
      dice[i] = nextDie()            # see §7.3 for Duplicate
  state.rollsUsed += 1

toggleHold(state, i):
  require 1 <= state.rollsUsed < 3
  held[i] = not held[i]
```

At the start of each turn `held = false`, `rollsUsed = 0`.

---

## 3. Canonical combination definitions

Used both for scoring and for opponent logic.

| Term | Definition |
|------|------------|
| value-count(v) | number of dice showing value `v` |
| color-count(c) | number of dice of color `c` |
| max value-count | maximum value-count over faces 1..6 |
| max color-count | maximum color-count over the 3 colors |
| most-frequent face | the **highest** face with the maximum value-count |
| most-frequent color | the color with the maximum color-count (tie-break to the **lower** index) |
| longest run | length of the longest sequence of consecutive faces among the dice ({1,2,3,5,6} → 3) |
| sum | sum of the values of all 5 dice |

| Combination | Condition |
|-------------|-----------|
| Three of a Kind | max value-count ≥ 3 |
| Four of a Kind | max value-count ≥ 4 |
| Full House | exactly 3 of one face + 2 of another (a Yacht is **not** a Full House except via Joker) |
| Small Straight | longest run ≥ 4 |
| Large Straight | longest run = 5 |
| Yacht | max value-count = 5 |
| Flush (c) | color-count(c) = 5 |
| Color Full House | exactly 3 dice of one color + 2 of another (a flush does not qualify; values don't matter) |
| Color Yacht | Yacht **and** all 5 dice the same color |

Nesting: Large Straight ⊂ Small Straight; Yacht ⊂ Four of a Kind ⊂ Three of a Kind.

---

## 4. Classic mode — scorecard (13 boxes)

### 4.1 Upper section

| Box    | Score |
|--------|-------|
| Aces   | sum of dice showing 1 |
| Twos   | sum of dice showing 2 |
| Threes | sum of dice showing 3 |
| Fours  | sum of dice showing 4 |
| Fives  | sum of dice showing 5 |
| Sixes  | sum of dice showing 6 |

**Upper bonus:** upper section total **≥ 63** → **+35** (63 = three dice of each face).

### 4.2 Lower section

| Box | Requirement | Score |
|-----|-------------|-------|
| Three of a Kind | ≥ 3 of one face | sum of **all** dice |
| Four of a Kind  | ≥ 4 of one face | sum of **all** dice |
| Full House      | 3 + 2 | 25 |
| Small Straight  | 4 in a row | 30 |
| Large Straight  | 5 in a row | 40 |
| Yacht           | 5 of one face | 50 |
| Chance          | none | sum of all dice |

The game has **no ranking of combinations**: each one is a separate box with its own rule.

### 4.3 Yacht bonus

A Yacht is rolled and the Yacht box is **already filled**:
- it holds **50** → **+100** (no limit on the number), regardless of where the roll is
  scored;
- it holds **0** → no bonus.

### 4.4 Joker rule

A Yacht is rolled and the Yacht box is already filled (50 or 0) — the player must still fill
a box, and the dice act as a "joker":

1. The matching upper box (Fours for five fours) is empty → the player **must** score there.
2. Otherwise — **any empty lower box**. As a joker: Full House 25, Small Straight 30,
   Large Straight 40 (full value); Three/Four of a Kind, Chance — sum of dice; in Color
   mode also Flush 35 (any color) and Color Full House 15.
3. All lower boxes filled → **0** in any empty upper box.

### 4.5 Totals

```
Upper total = sum of upper boxes + upper bonus (35 or 0)
Lower total = sum of lower boxes + Yacht bonuses (100 each)
Grand total = Upper total + Lower total
```

Maximum without Yacht bonuses: **375**.

---

## 5. Color mode — scorecard (17 boxes)

All Classic boxes and rules stay **unchanged and ignore color**. Four boxes are added to the
lower section:

| Box | Requirement | Score |
|-----|-------------|-------|
| Flush (red)      | all 5 dice red | 35 |
| Flush (green)    | all 5 dice green | 35 |
| Flush (blue)     | all 5 dice blue | 35 |
| Color Full House | 3 of one color + 2 of another | 15 |

- Flush (c) requires a flush **of color c specifically** **[proposal]** — the source says any
  flush fits any of the three boxes, which contradicts their names (see §13).
- Color Full House: a flush (5 of one color) does **not** qualify.
- Joker extends to the color boxes (§4.4, item 2).

### 5.1 Color Yacht bonus

A **Color Yacht** is a Yacht whose 5 dice are all the same color. It awards **+100** if:
- the Yacht box **already holds 50**, **or**
- this roll is scored into the Yacht box on this turn.

If the Yacht box holds 0, there is no bonus. It stacks with the regular +100 (§4.3): a
repeat Color Yacht with Yacht = 50 gives +200 on top of the box score.

### 5.2 Totals

```
Upper total = sum of upper boxes + upper bonus (35 or 0)
Lower total = sum of lower boxes (incl. 3 Flush + Color Full House)
            + Yacht bonuses (100 each) + Color Yacht bonuses (100 each)
Grand total = Upper total + Lower total
```

A match is 17 turns. Maximum without bonuses: **495** (375 + 3 × 35 + 15).

---

## 6. Turn scoring algorithm

### 6.1 Legal boxes

```
legalBoxes(dice, card):
  empty = { b : card[b] == empty }
  if isYacht(dice) and card[Yacht] != empty:        # Joker
    up = upperBoxFor(dice[0].value)
    if up in empty:              return { up }
    lowerEmpty = empty ∩ LOWER                       # in Color, LOWER includes the color boxes
    if lowerEmpty != ∅:          return lowerEmpty
    return empty                                     # only upper boxes left → 0
  return empty
```

### 6.2 Score for a box

```
scoreFor(box, dice, card):
  joker = isYacht(dice) and card[Yacht] != empty
  switch box:
    Aces..Sixes      : v * valueCount(v)
    ThreeOfAKind     : maxValueCount >= 3 ? sum : 0
    FourOfAKind      : maxValueCount >= 4 ? sum : 0
    FullHouse        : (isFullHouse or joker) ? 25 : 0
    SmallStraight    : (longestRun >= 4 or joker) ? 30 : 0
    LargeStraight    : (longestRun == 5 or joker) ? 40 : 0
    Yacht            : isYacht ? 50 : 0
    Chance           : sum
    Flush(c)         : (colorCount(c) == 5 or joker) ? 35 : 0
    ColorFullHouse   : (isColorFullHouse or joker) ? 15 : 0
```

All point values (25/30/40/50/35/15/35/100/63) come from the **rules configuration** and are
not hard-coded: they may still change.

### 6.3 Committing a turn

```
commit(player, box, dice):
  require box in legalBoxes(dice, player.card)
  wasYachtBox = player.card[Yacht]                   # before scoring
  player.card[box] = scoreFor(box, dice, player.card)

  if isYacht(dice):
    if wasYachtBox == 50:                      player.yachtBonus += 100
    if mode == Color and isFlush(dice)
       and (wasYachtBox == 50 or box == Yacht):
                                               player.colorYachtBonus += 100
  advanceToNextPlayer()
```

The upper bonus is computed on the fly when totals are calculated and is shown as soon as
the upper section reaches 63.

---

## 7. Game modes

Three modes; there is no campaign (journey). In each mode the player chooses the rules:
**Classic** or **Color**.

### 7.1 Free game

- Line-up: **one person alone** (solo, for a high score), or **two people on one device** who
  hand it to each other turn by turn (*face to face*). No bots: playing a bot is Battle or
  Duplicate (D-042).
- Face to face, each person has a name, typed when the game is set up; who moves first is drawn at
  random from the match seed and shown at the start. The next player's turn opens as soon as the
  last one writes, marked as theirs; nothing is hidden between turns.
- Rolls are random, each player has their own.
- Win by Grand total. Solo counts for the high scores (§7.4); face to face does not.
- The engine's Free game takes any line-up of one to four seats, bots included: the simulator and
  the engine's tests play a bot alone in it. The game offers only the two line-ups above.

### 7.2 Battle

**The player against one bot**, highest score wins.

- The player chooses an opponent from the roster (§9) and the rules (Classic / Color).
- Rolls are ordinary and random, each player has their own.
- Players alternate turns, **the player first**; the higher Grand total wins.
- Two people against each other play face to face in Free game (§7.1), who moves first drawn at
  random from the match seed.

### 7.3 Duplicate

**The player against one bot, both get the same dice.** The winner is whoever made better
use of the same rolls, not whoever got luckier.

- The player chooses an opponent from the roster (§9) and the rules (Classic / Color).
- Before the match a **scenario** of rolls is generated: for each turn `t`, three sets of 5
  dice `S[t][1..3][0..4]` (value + color).
- Roll `k` of turn `t`: die `i`, if not held, gets `S[t][k][i]`; a held die stays. As long
  as the hold decisions match, the player and the bot see the same dice; once they diverge,
  each gets what would have come up for them on the same rolls.
- **Turn order:** the player plays turn `t` first, then the bot plays turn `t` on the same
  scenario.
- **The bot does not peek** (§8.1): it sees neither the scenario nor how the player played
  the current turn (what was held, where it was scored). To the bot, the player's card is
  in its state **before** turn `t`.
- The higher Grand total wins.

### 7.4 High scores

The best Grand total a person has made, kept on the device (D-048).

- **Six rows**, one per mode and rules: Solo Classic, Solo Color, Battle Classic, Battle Color,
  Duplicate Classic, Duplicate Color. Each row is its name and its best score; a row with no
  finished match yet shows none.
- **What counts:** the person's Grand total in every finished match of that mode and rules — in
  Battle and Duplicate won or lost, against any opponent. Face to face (§7.1) does not count. A
  score replaces the row's only if it is higher.
- **At a match's end**, a score that set a new best is marked as one, with the previous best beside
  it — or, for a row's first score, as the first in that row.
- **Clearing:** the table can be cleared, all rows at once, after a question (Cancel focused).

### 7.5 Your record against each opponent

Kept on the device beside the high scores (D-050).

- **Per opponent, per mode and rules** — Battle and Duplicate, each in Classic and in Color: the
  matches won, lost and drawn, and the person's best Grand total against that opponent.
- **What counts:** every finished Battle or Duplicate match, by the standings at its end (§2.2).
- The record is shown on the Opponents screen, with each opponent's tiers (§9) and how they play.

---

## 8. Opponent logic

### 8.1 Principles

1. **Reproducibility.** A decision is a function of (rules, dice, roll number, all players'
   cards, profile, match seed). The seed is chosen at random when the match starts: to the
   player the bot is unpredictable, for development it is reproducible (replays, bugs,
   tests).
2. **Fairness.** The bot does not know future rolls (including the Duplicate scenario) and
   cannot see the generator. In Duplicate it does not see how the player played the
   current turn. Enforced in code: the opponent logic receives only an allowed projection of
   the state (`BotView`), not the whole game state; a test checks that the bot's decisions
   do not change with the player's actions in the current Duplicate turn.
3. **Data, not code.** A new opponent = a new profile (§8.6). Character and strength come
   only from parameters.
4. **One evaluation, different perception.** The core has a single position evaluation
   model (§8.3–8.4). The profile changes **what the bot sees** (horizon, colors) and **what
   it wants** (box weights, risk, bonus).
5. **Controlled randomness.** Randomness lies in **what** the bot chooses from, not in **how
   badly** it errs (§8.8): choosing among near-equals, a mood per match, in-character
   mistakes. A weak bot plays weakly, but not strangely; there are no gross errors "just
   because".
6. **Explainability.** Every decision comes with a reason (§8.9).

### 8.2 What the bot decides

Input: rules, `dice`, `rollsUsed`, its own card, opponents' cards, profile, seed.

Output — one of:
- **hold** a subset of dice (32 masks) and roll;
- **score** in a box from `legalBoxes` (§6.1).

Scoring "now" is the "hold all 5" mask followed by scoring, so both decisions are compared
on the same scale.

### 8.3 Value of scoring in a box

For box `b` with dice `d`:

```
V(b, d) = w[b] × score(b, d)                       # points now, style weight
        + bonusW × 35 × (P_bonus(after) − P_bonus(before))   # contribution to upper bonus
        + extra(b, d)                               # Yacht / Color Yacht bonuses, if earned
        − reserveW × Reserve[b][turnsLeft]          # what we lose by closing the box
```

- `score(b, d)` — per §6.2 (including Joker).
- `P_bonus(state)` — the probability of reaching 63 in the upper section given the current
  upper score and set of open upper boxes. Table `UpperTable[openUpperMask][upperTotal]`
  (64 × 64 values), computed once offline by simulating a "strong" bot. This makes the bonus
  a "box with a floating value", and the bot itself understands when three sixes are still
  on plan and when the plan has already failed.
- `extra` — +100/+100 for the Yacht / Color Yacht bonus, if this scoring earns them (§4.3,
  §5.1). They are also counted indirectly: by scoring 50 in Yacht the bot opens up future
  bonuses — this is part of `Reserve[Yacht]`.
- `Reserve[b][turnsLeft]` — how much box `b` yields on average if left for later, with
  `turnsLeft` turns remaining. The table is calibrated by simulation (§10.1); for fixed-value
  boxes it is `value × P(make it in the remaining turns)`, for sum boxes — the average
  actually scored. At `turnsLeft = 1` the reserve is 0.
- A zero in a box: `V = bonus effect − reserveW × Reserve[b]` — the box with the lowest
  weighted reserve is "burned" first. **The sacrifice order is not a fixed list; it follows
  from the values** and changes with character: a Yacht hunter saves Yacht, while a rookie
  with `reserveW = 0` sacrifices by tie-break (§8.6).

### 8.4 Hold evaluation

For mask `m` (which dice are held) with `r` rolls remaining:

```
E_0(d)      = max over b ∈ legalBoxes   V(b, d)              # no rolls left: best available
E_1(d)      = max over m  Σ_outcomes P(o | d, m) × E_0(o)    # 1 roll left
E_2(d)      = max over m  Σ_outcomes P(o | d, m) × E_1(o)    # 2 rolls left
```

The bot picks the mask with the highest `E_r`; the "hold everything" mask corresponds to
`E_0(d)` — score now.

**Computing it exactly, in both modes.** A die has `n` "faces": 6 in Classic, 18 in Color
(value × color, §1). Order does not matter to any box, so a position is a multiset of dice. The
dice are independent, so rerolling `k` dice is rolling one die, then `k − 1`: for a multiset `K` of
kept dice,

```
EV(K) = f(K)                                 when K has 5 dice
EV(K) = (1/n) × Σ over the n faces x  EV(K + x)   otherwise
```

with `f = E_0` for one roll left and `f = E_1` for two. The kept multisets of up to five dice number
462 in Classic and 33,649 in Color, each needing `n` look-ups; the same recursion over `f²` gives
the spread `σ`. `E_1` of every five-dice multiset is the μ of the mask chosen there. So `E_2` is
exact in Color too — tens of milliseconds — with no approximation and no sampling (`DECISIONS.md`
D-012).

`E_0` for every five-dice multiset is cheap because the Classic boxes ignore color and the color
boxes ignore values (§5): for a roll that is not a Yacht, `E_0` is the larger of the best value box
(it depends on the 252 value multisets only) and the best color box (on the 21 color multisets
only). A Yacht is valued directly — the Joker narrows its legal boxes, and a Color Yacht earns its
bonus.

**Risk.** For each mask, not only the mean `μ` but also the spread `σ` of `E_{r−1}(o)` over
outcomes is computed. Selection criterion: `μ + λ × σ`, where `λ` is the risk appetite from
the profile (`λ > 0` — prefers "taking a chance for something big", `λ < 0` — the safe
option).

**No dominated option** (`DECISIONS.md` D-036–D-038). `μ + λσ` can rank first an option that
another beats in every outcome: with `λ < 0` it rewards a smaller spread, and keeping a die the
target cannot use rolls fewer dice — less spread, never more of the target (5 5 3 for Fives, not
5 5). So before the choice the dominated options are dropped. Option `a` **dominates** `b` when,
over the values the bot reaches (`E_0` with one roll left, the `μ` of its next choice with two;
"score now" a certain `V`), `a` is at least as likely as `b` to reach every value and more likely
for some (first-order stochastic dominance). A **hold** is dropped when any option dominates it; a
**score now** when a hold does (5 5 and a reroll over 10 in Fives now); two scores are not compared
— two certain values always order, and choosing among boxes of near-equal value is layer 1's
(§8.8). The outcomes are exact (spread a die at a time over the dice space, as §8.9's targets);
only options that may be chosen are judged, and only one with a larger mean can dominate. At
`λ = 0` the best by `μ` is never dominated, so a calm bot's choices — and the tables of §10.1 —
are unchanged. Inside `E_2` the choice at the next roll is still by `μ + λσ` alone: it is the
bot's estimate of its next decision, which, when it comes, is made by this rule.

Inside `E_2`, the value of a position after the first reroll, `E_1(o)`, is the **mean `μ`** of
the mask the bot would choose there (by `μ + λσ`), not its `μ + λσ`: risk shapes the choice, not
what a position is believed to be worth, so `λ` does not compound over two rolls. The "hold
everything" option is worth `E_0(d)`, plus `impatience` at the decision itself **[proposal —
revisit in calibration]**.

### 8.5 Perception horizon

The profile sets how far the bot "sees":

| `horizon` | With 2 rolls left it uses | With 1 roll | Behavior |
|-----------|---------------------------|-------------|----------|
| 2 | `E_2` | `E_1` | full evaluation |
| 1 | `E_1` (as if this roll were the last) | `E_1` | underestimates long shots, rolls "one step ahead" |
| 0 | naive hold (below) | naive hold | sees only the current dice |

**Naive hold (`horizon = 0`).** A target box with the highest `V(b, d)` among empty boxes is
chosen; the dice that **already contribute** to that box are held, the rest are rerolled. If
all 5 contribute or `V(target) + impatience ≥ stopValue` — score now (`impatience` is the
lazy bot's wish to stop **[proposal]**).

| Target box | Contributing dice |
|------------|-------------------|
| Aces…Sixes | dice of the target face |
| Three / Four of a Kind, Yacht | dice of the most-frequent face |
| Full House | triple + pair; if only a triple — the triple; if only pairs — both pairs |
| Small / Large Straight | one die for each face of the longest run |
| Chance | dice ≥ 4 |
| Flush (c) | dice of color c |
| Color Full House | 3 + 2 by color; if only 3 — those; if only pairs — both |

This is exactly how a rookie plays: "I've got three fours — I'll keep the fours."

### 8.6 Opponent profile

```yaml
profile:
  id: string
  name: string                  # our own character
  homeMode: classic | color     # "home" mode (for the card and Battle)
  base:                         # parameters for both modes
    horizon: 0 | 1 | 2
    reserveW: 0..1              # how much it values boxes' future (0 — greedy)
    bonusW: 0..1.5              # how much it values the upper bonus
    risk: -0.5..+0.5            # λ in μ + λσ
    riskMax: risk..+0.5         # the most risk the standings can push λ to (§8.7); default 0.5
    boxW:                       # box weights, default 1.0
      Yacht: 1.0
      ...
    colorAwareness: 0..1        # multiplier on the value and reserve of color boxes
    impatience: 0..15           # bonus to "score now" (points); a lazy bot stops early
    stopValue: number           # for horizon 0: score when V(target) ≥ stopValue
    tableAwareness: 0..1        # accounting for standings (§8.7)
    tieBreak: [box, ...]        # order on equal values (incl. where to put a 0)
    # randomness (§8.8)
    temperature: 0..5           # T, points: how "blurred" the choice among near-equals is
    cutoffK: 3                  # cutoff: options worse than the best by more than k×T are not considered
    endgameT: 0.3               # multiplier on T in the last 3 turns
    mood:                       # per-match mood amplitudes
      risk: 0..0.2
      boxW: 0..0.15
      bonusW: 0..0.3
    quirks: [{ id, trigger, effect, p }]   # in-character mistakes
  classic: { ...overrides... }
  color:   { ...overrides... }
```

The level is set separately for each mode — this is how Classic and Color specialists come
about: the same character with `horizon: 2` at home and `horizon: 1` away.

A `colorAwareness` below 1 makes the three Flushes and Color Full House "invisible" by exactly
that much: at 0 the bot doesn't pursue them and sacrifices them first; at 0.5 it takes them
when they fall into its lap, but doesn't spend rerolls on them.

### 8.7 Standings and reproducibility

**What the bot sees of its opponents.** Their cards as they stand — in Free game and Battle
including the turns already played this round, as a person at the table would see them. In
**Duplicate**, as they stood at the start of the round: the person plays the round first, and the
bot must not see how they played the same dice (§8.1).

**Projection.** `Proj(p) = p's grand total + Σ_open Reserve[b][n] + B × P_bonus(open upper,
upper total)`, where `n` is p's turns still to play, this one included, and `B` the upper bonus
(35, from the rules config) — the last term only while p has not yet earned the bonus (once earned
it is in the grand total). Deficit `D = max_opponents Proj − Proj(me)`; with no opponent, `D = 0`.

**Dynamic risk.** `λ_eff = clamp(λ + tableAwareness × clamp(D / 40, −1, 1) × 0.4, −0.5, riskMax)`.
The one behind takes risks, the leader plays safe — each character only as far as its own
`riskMax` (default 0.5). With `tableAwareness = 0` behavior does not depend on opponents. `λ_eff`
replaces `λ` everywhere in the decision (§8.4), the choices inside the search included.

**Livelier, not stronger.** Reading the standings makes a bot more human — the one behind gambles,
the one ahead plays safe — and that is why it is there; it does not make the bot stronger. Measured
(step 007): the Magister with `tableAwareness` 1 beats himself without it in only 48.6% ± 1.0%
(Classic) and 48.8% ± 1.0% (Color), about 9 points a match lower. That cost is accepted: the
Magister reads the standings less (0.5, §9.1) — then 49.3% ± 1.0% (Classic) and 49.9% ± 1.0%
(Color), about 5 points a match — and Margo, whose character it is, fully; calibration (§10.3) sets
strength with the standings on, as the bots play (`DECISIONS.md` D-017).

**Closing out** — on the bot's last turn, only when `tableAwareness > 0`:
- **A player's maximum possible** is their grand total + the most each open box can score (an
  upper box five of its face; Three/Four of a Kind and Chance 30; the fixed boxes their points)
  + the upper bonus if not yet earned and still reachable. Future Yacht and Color Yacht bonuses
  are **not** counted: the bound is what the boxes can give.
- **A guaranteed win:** scoring some legal box now leaves the bot's total (with the bonuses that
  scoring earns) strictly above every opponent's maximum possible. The bot scores it without
  rerolling — of such boxes, the one with the highest `V`. (An opponent's later Yacht bonus can
  still beat it: a rare, accepted miss.)
- **A guaranteed loss:** the bot's own maximum possible is below some opponent's grand total. Then
  `λ_eff = riskMax` — playing for a miracle.

**Reproducibility.** Every random choice the bot makes (§8.8 layers, tie-breaks) draws from
`rng = hash(matchSeed, playerId, turn, rollsUsed, purpose)` — one purpose per layer (the choice,
the quirks; the mood keyed by the seat alone). The bot is handed these streams, never the match
seed: with the seed it could derive the dice's streams too.
Where the bot decides apart from the page (a Web Worker), its seeds cross as numbers — a
generator cannot — and the worker's decoder turns them into streams before anything else reads
them: the decoder holds the seeds, as the page's controller does; the bot gets only the streams
(`DECISIONS.md` D-029).
`matchSeed` is chosen at random when the match starts. Replaying a match with the same
`matchSeed` and the same human decisions produces the same bot moves. The bot's generator is
**separate** from the dice generator and the Duplicate scenario — the bot cannot learn
anything about the rolls from its own numbers.

### 8.8 Randomness

Three layers. All draw from `rng` (§8.7).

**Layer 1 — choosing among near-equals (all bots).**
Each decision has options (hold masks or legal boxes) with a score `U` (`μ + λσ` for
holding, `V` for scoring). With rolls left, every legal box is an option of its own — "score in
b now", `U = V(b) + impatience` — beside the holds, so a near-equal box can be taken as well as a
near-equal hold. At horizon 0 the choice is the **target box** (by `V`); the bot then holds the
dice that contribute to it, as in §8.5.

```
U_best = max U(a)                            # over the undominated options (§8.4)
cand   = { a undominated : U_best − U(a) ≤ cutoffK × T }
P(a)   ∝ exp((U(a) − U_best) / T)          # T = 0 → always the best
```

- Near-equal options (Three of a Kind for 23 or Chance for 22) are chosen differently from
  match to match — like a human would.
- With a big difference (a made Large Straight vs a reroll) a mistake is practically
  impossible; no special safeguards for "obvious" moves are needed.
- The bot errs in proportion to the cost of the error: small inaccuracies are frequent, gross
  ones are excluded by the cutoff.
- In the last 3 turns `T × endgameT`: losing stupidly at the end is the most annoying.
- A dominated option is never a candidate (§8.4, D-038): a near-equal choice, never a junk keep.
  A quirk's choice (layer 3) is its own.
- `exp` is the engine's own, built from `+ − × /` only, so a choice is the same in every browser
  engine (`Math.exp` may differ in the last bits — `BUILD-PLAN.md` §3.2, D-019). A draw is a
  32-bit integer from the bot's stream scaled to the total weight.

**Layer 2 — mood per match (all bots).**
At the start of a match the profile parameters are shifted by a random amount within the
`mood` amplitudes: `risk ± mood.risk`, each `boxW[b] × (1 ± mood.boxW)`,
`bonusW ± mood.bonusW`. Each shift is drawn on its own — every box's weight too — from a normal
distribution with σ = amplitude / 2, truncated at ± the amplitude (redrawn beyond it), so most
moods are close to the character and a few reach the edge; each parameter then stays in its range
(`risk` in [−0.5, riskMax]). The normal draw is the sum of 12 uniform draws minus 6 — additions
only, the same everywhere (D-019). Within a match the mood is constant: the bot plays consistently, but
matches differ ("Lenny is feeling extra reckless today"). The amplitudes are small compared
with the differences between characters — the accountant never turns into a gambler. Mood
can be shown in the UI **[proposal]**.

**Layer 3 — in-character mistakes (weak and mid-level bots).**
A `quirk` is a slip typical of the character: `trigger` (a position condition), `effect`
(what changes in the evaluation of **this** decision), `p` (probability). Before a decision,
for each fired trigger the effect is applied with probability `p`. The player sees a
personality in it, not a glitch. List — §9.2.

**Layer 4 — reacting to the course of the match** (tilt after zeros, complacency when far
ahead) — postponed until playtesting (§13).

**Constraints for all layers:**
- legal moves only, the Joker rule is respected;
- "closing out" in the last round (§8.7) is done without randomness;
- layer 1 never picks an option beyond the cutoff;
- a quirk changes only the evaluation of one decision, never the rules or the profile.

### 8.9 Explainability

Every decision returns a structure:

```
Decision {
  action: hold(mask) | score(box)
  value: number                   # E_r of the chosen option
  alternatives: [{action, value}] # top 3, descending; none dominated among those within reach (§8.4)
  reason: {
    targetBoxes: [box, ...]       # which boxes "pull" the chosen mask
    bonusEffect: number           # upper bonus contribution
    tableEffect: number           # λ adjustment from standings
  }
  randomness: {
    regret: number                # U_best − U(chosen); 0 — the best was taken
    quirk?: id                    # if an in-character mistake fired
  }
  mood: { risk, boxW, bonusW }    # this match's mood
}
```

- `targetBoxes`: for a score, the box; for a hold, the boxes that are the best to score in, by
  `V`, in at least 20% of the positions one roll from the chosen hold (by probability), most
  likely first **[proposal]**.
- `bonusEffect`: the upper-bonus term of `V` (§8.3) for a score; 0 for a hold.
- `tableEffect`: `λ_eff − λ` (λ after the mood), 0 without the standings.

`quirk` and `mood` are ready-made material for the character's lines in the UI.

Needed for debugging, tests and hints to the player ("a hint from Old Frank").

### 8.10 Performance

Budget: a decision is ready within the step of the bot's turn that shows it (about 0.7 s,
`DECISIONS.md` D-028), so the player waits only for the turn being shown; **≤ 100 ms** is the target
for a warm decision (D-031). The worst case — a horizon-2 Color decision with two rolls left, exact
`E_2` (§8.4) — measured in the bot's Web Worker over https (step 011; the slowest of 59, which bounds the 95th
percentile): warm 7–19 ms in desktop Chromium and WebKit, on a Samsung Galaxy S23 and an iPhone
17 Pro; the worker's first decision, its tables built, 64–239 ms, once a session. Classic is cheaper. The `UpperTable` and `Reserve` tables are
precomputed data, not computed at runtime. Dropping the dominated options (§8.4, step 013) costs
about half as much again: in Node, one thread, Color, p95 7–7.7 ms without it, 11–12 ms with it;
the browsers and phones were not measured again.

**No decision.** If the worker fails, the page decides through the same code (D-030). If even that
refuses — a bug, never a normal match — the bot writes the dice on the table now in the open box
that scores most for them (ties: the first in card order), through the match's own rules, and the
match goes on; the game shows no error (D-034). Such a move is not the bot's decision and need not
replay from the seed.

---

## 9. Roster: seven opponents

Names are our own; they can be replaced without changes to the logic. The game's primary
language is English (`DECISIONS.md` D-001), every character has an English name; the Russian
names are for the Russian localization (D-003). The characters are not levels: strength is one
of three **tiers**, set per mode — *basic*, *strong*, and the Magister on *top* (D-020); within a
tier they differ by how they play, not by how well. Actual strength is calibrated (§10.3).

| # | id | Name (en) | Name (ru) |
|---|----|-----------|-----------|
| 1 | `tema` | Timmy | Тёма |
| 2 | `zina` | Mrs. Pemberton | Зинаида Павловна |
| 3 | `lekha` | Lenny All-In | Лёха Ва-банк |
| 4 | `iris` | Iris | Ирис |
| 5 | `fedor` | Old Frank | Фёдор Степаныч |
| 6 | `margo` | Margo | Марго |
| 7 | `magistr` | The Magister | Магистр |

| # | Name | Character | Classic tier | Color tier | Home |
|---|------|-----------|---------|-------|------|
| 1 | **Timmy** | schoolkid rookie: keeps "whatever looks pretty", doesn't think ahead, loves colors in Color | basic | basic | color |
| 2 | **Mrs. Pemberton** | accountant: upper section, the bonus, no risk at all; colors are "silly" | basic | basic | classic |
| 3 | **Lenny All-In** | gambler: chases Yachts, straights and flushes; lots of zeros, high variance | basic | basic | color |
| 4 | **Iris** | artist: Color specialist, average at Classic | basic | strong | color |
| 5 | **Old Frank** | veteran: strong at Classic, doesn't "believe in" colors | strong | basic | classic |
| 6 | **Margo** | strategist: watches the standings, takes risks when behind, plays it tight when ahead | strong | strong | classic |
| 7 | **The Magister** | the strongest: full calculation in both modes, cold, keeps the standings in mind | top | top | — |

### 9.1 Parameters (calibrated, steps 009 and 013)

Calibrated to §10.3 with every layer of randomness on; where two values are given, Classic /
Color. What moved from the starting values, and why, is in `claude/dev/009-calibration/`.

| Parameter | Timmy | Mrs. P. | Lenny | Iris | Frank | Margo | Magister |
|-----------|-------|---------|-------|------|-------|-------|----------|
| horizon classic / color | 0 / 0 | 1 / 1 | 1 / 2 | 1 / 2 | 2 / 1 | 2 / 2 | 2 / 2 |
| reserveW | 0 | 0.8 | 0 | 0.9 | 1.0 | 1.0 | 1.0 |
| bonusW | 0 | 1.5 | 0.5 | 0.9 | 1.1 | 1.0 | 1.0 |
| risk λ | 0 | −0.4 | +0.5 | +0.1 | −0.1 | 0 (dynamic) | 0 (dynamic) |
| boxW: Yacht | 1 | 0.5 | 3.5 | 1 | 1 | 1 | 1 |
| boxW: Large Straight | 1 | 0.8 | 1.3 | 1 | 1 | 1 | 1 |
| boxW: Aces/Twos | 1 | 1.6 | 0.3 | 1 | 1 | 1 | 1 |
| boxW: Threes … Sixes | 1 | 1.6 | 1 | 1 | 1 | 1 | 1 |
| boxW: Chance | 1 | 1.2 | 0.4 | 1 | 1 | 1 | 1 |
| boxW: Flush ×3 / CFH | 1 | 1 | 1.3 | 1.3 | 1 | 1 | 1 |
| colorAwareness | 1 | 0.3 | 1 | 1 | 0.2 | 0.9 | 1 |
| impatience | 10 | 0 | 0 | 0 | 0 | 0 | 0 |
| stopValue (horizon 0) | 20 | — | — | — | — | — | — |
| tableAwareness | 0 | 0 | 0 | 0.3 | 0.3 | 1 | 0.5 |
| riskMax (§8.7) | 0.5 | 0.5 | 0.5 | 0.5 | 0.5 | 0.5 | 0.5 |
| tieBreak (where the 0 goes) | upper bottom-up, then lower in order | Chance, Yacht, 4K, … | Aces, Twos, Threes, Chance, … | as Magister | as Magister | as Magister | by lowest Reserve |
| temperature T | 4 | 2.7 / 2 (013) | 4 / 5 (013) | 2 / 1.5 | 0.7 / 1 | 0.6 | 0.3 |
| mood: risk / boxW / bonusW | 0.1 / 0.15 / 0 | 0.1 / 0.1 / 0.2 | 0.2 / 0.15 / 0.1 | 0.1 / 0.1 / 0.2 | 0.1 / 0.1 / 0.2 | 0.1 / 0.1 / 0.2 | 0.05 / 0.05 / 0.1 |
| quirks | yes | yes | yes | yes | yes (Color) | — | — |

### 9.2 In-character mistakes (calibrated, step 009)

| Character | Quirk | Trigger | Effect | p |
|-----------|-------|---------|--------|---|
| Timmy | "colorful means good" | Color: ≥ 3 dice of one color, rolls left | holds dice of that color instead of his target | 0.3 |
| Timmy | "Chance, just in case" | best `V` < 15, Chance empty | scores in Chance | 0.4 |
| Mrs. Pemberton | "Yacht is frivolous" | 4 of a kind after roll 2, Yacht empty | doesn't roll again, scores in an upper box or Four of a Kind | 0.5 |
| Lenny | "big or nothing" | made Small Straight, Large Straight empty, rolls left | rolls on for the Large Straight | 1 |
| Lenny | "sixes are lucky" | a pair of sixes on roll 1 | holds the sixes, goes for a Yacht | 0.9 |
| Iris | "color beats numbers" | Color: ≥ 3 of one color and three of one value | chooses the hold by color | 0.3 |
| Old Frank | "didn't notice the flush" | Color: 4 of one color | evaluates color boxes with `colorAwareness = 0` | 0.5 |

How they differ in play:

- **Timmy** holds three fours, rolls once and scores "whatever came up"; he puts zeros in
  Aces, the bonus doesn't exist for him. Sometimes he lands a flush by accident and is
  delighted.
- **Mrs. Pemberton** methodically goes for 63: three fives go in Fives, even with a straight
  in sight. A Yacht for her is "if it comes on its own". A steady ~210 in Classic, rarely below 170.
- **Lenny All-In** with a pair of sixes on the first roll goes for a Yacht, chases a gapped
  straight to the very end, loves a flush in Color. Huge spread: 280 one time, 140 the next.
- **Iris** in Color thinks two rolls ahead and carefully collects the color boxes; in Classic
  she sees one step ahead — good, but no more.
- **Old Frank** is the best "classic" player short of the Magister; in Color he effectively
  ignores the color boxes and sacrifices them first, which is why he loses to Iris in Color.
- **Margo** plays like Frank, but with the standings in mind: behind, she raises the risk;
  ahead, she takes sure things. In Color slightly weaker than the Magister.
- **The Magister** is the model at its maximum: full horizon, exact reserve, standings. The
  benchmark for calibrating everyone else.

---

## 10. Calibration, simulator, tests

### 10.1 Tables

- `Reserve[b][turnsLeft]` and `UpperTable[mask][total]` are computed **by simulating the
  Magister** iteratively: the first run reads the rough starting estimates, the tables are
  recomputed from the matches played, and the next run reads them — until they stop changing.
  Separately for Classic and Color. Stored as data. The tables are computed by the Magister
  **without randomness** (`T = 0`, no mood).
- **What is measured.** `Reserve[b][n]`: after each turn, for every box still open with `n − 1`
  turns to go, the points that box ends the match with — a zero it was later sacrificed with
  included; the mean over all such observations. `UpperTable[mask][total]`: after each turn, the
  open upper boxes and the upper total; the share of those observations whose match made the bonus.
- **Rare cells.** A cell seen few times leans on the rough estimate `p₀` (or `r₀`):
  `(Σ observed + k × p₀) / (count + k)`, `k = 20` **[proposal]** — the estimate counts as twenty
  observations, so a cell the matches visit often is the data's, and one they barely visit stays
  near the estimate. `UpperTable` is then made non-decreasing in the upper total for each mask.
- **How many matches — from the precision, not a fixed count.** Matches run in batches; the run
  stops when every cell visited by at least one match in five has a 95% confidence half-width of
  at most **±1 point** (`Reserve`) and **±0.05** (`UpperTable`) **[proposal]**, or at a cap of
  50,000 matches. (The worst `Reserve` cell, Yacht — 50 or 0 — has σ ≈ 23 points, so ±1 needs
  ≈ 2,000 observations; a share ±0.05 needs ≈ 400: about 10,000 matches for a cell one match in
  five visits. Decisions differ by points, and the rough estimates are off by tens.) **Iterations**
  stop when the tables agree with the previous iteration's: at most 5% of those cells moved by more
  than **both** the two runs' combined 95% interval `√(h₁² + h₂²)` and the precision asked for
  (±1 point, ±0.05) **[proposal]**. Both, because each alone fails: with hundreds of cells, noise
  alone moves about 5% beyond the interval; and the Magister plays a little differently with each
  run's tables, so a tight cell (an upper box: ±0.05 points) shows real shifts of a fifth of a point
  that change no decision by the standard the tables are held to. At most 5 iterations. The report states the matches run and the
  half-widths reached (`DECISIONS.md` D-014).
- Profile strength is calibrated **with all randomness layers enabled** — exactly how the
  bots play against the player.
- Combination probabilities (§12) are recomputed by the same simulator for a Flush of a given
  color and for Color Full House.

### 10.2 Simulator

No UI: runs N thousand matches — solo, profile vs profile, round robin — for each mode.
Per-profile report: mean score and σ, head-to-head win rate, upper bonus frequency, Yacht
frequency, share of zeros, color box usage, decision time.

### 10.3 Acceptance criteria

- **Tiers** (§9, D-020), in each mode, with every layer of randomness on: every strong bot beats
  every basic one in **≥ 60%** of duels; the Magister beats every strong one beyond the noise (the
  win share's 95% interval above 50%). Within a tier no order is asked for. A pair is measured
  until its interval clears the threshold, or to ±1% — then judged by its estimate.
- **What that means in points.** At a match's spread (σ ≈ 55 in Classic, 55–70 in Color) 60%
  needs a gap of about 20 points in the mean, and 55% about 10. With the measured tables and no
  randomness the Magister averages **243.6 ± 1.8** in Classic and **333 ± 2** (σ ≈ 71) in Color
  (step 006); the theoretical solo optimum in Classic is ≈ 254. So, as guides: Classic — basic
  ≤ ≈ 220, strong ≥ ≈ 230; Color — basic ≤ ≈ 275, strong ≥ ≈ 290. (009 had basic ≤ ≈ 205 and
  ≤ ≈ 265; without their dominated choices the basic play better — step 013, D-038 — and what is
  judged is the duels, not the means.)
- **Specialization** is the tiers: Frank is strong in Classic and basic in Color, Iris the other
  way round — so each beats the other at home in ≥ 60%.
- **Distinct styles**, in the character's home mode: Mrs. Pemberton gets the upper bonus more
  often than anyone but the Magister; Lenny has the most Yachts, the most zeros but Timmy's (his
  come from not knowing better), and the largest spread for his mean, σ / mean (D-021).
- **Reproducibility:** same state + seed → same decision (test on fixed positions).
- **Variety:** in the same position with different seeds the bot chooses different moves
  only among options within the `cutoffK × T` cutoff.
- **No dominated choices** (§8.4, D-037, D-038): no bot, by its criterion or by layer 1, chooses a
  hold that another option dominates — `npm run sim -- dominance <mode>` judges every hold with
  one roll left by an oracle independent of the engine's search: none (step 013).
- **No gross errors:** a strong or top bot never makes a decision with `regret > 10` points
  without a fired quirk — by construction, `cutoffK × T ≤ 10` for them (layer 1 never chooses
  beyond the cutoff); the Magister loses ≤ 3 points per match on average to randomness
  **[proposal]** (paired against his calm self on the same seeds).
- **Legality:** all moves from `legalBoxes`, including Joker, over 100,000 matches.
- **Configurability:** changing point values in the rules config requires no logic changes
  (test: Full House = 30 → profiles play, tables are recomputed).
- **Performance:** p95 decision time ≤ the §8.10 budget.

---

## 11. What the reference game taught us

The reference implementation (`ea.md`) produces interesting matches, but its opponent logic
is only an example for us. What we took as an idea and what we did differently:

| Reference | Ours |
|-----------|------|
| A per-box advisor with hand-made confidence tables | One value function based on probabilities and calibrated reserves (§8.3–8.4) |
| Weakness = randomly picking a non-best candidate (weights 45/30/15/10 regardless of the cost of the error) | Weakness = narrow horizon, no reserve or bonus in the evaluation (§8.5–8.6); randomness = choosing among near-equals, mood, in-character mistakes (§8.8) |
| Box sacrifice order as a list | Follows from values and the profile's tie-break |
| One "smart" profile for all strong opponents | Seven profiles with different characters, level set per mode |
| Upper / Lower modes for the strong bot | Not needed: `P_bonus` and `Reserve` produce the same behavior naturally |
| Accounting for opponents when scoring a zero | Standings handled via dynamic risk and closing out (§8.7) |
| Upper section bonus as a separate goal | Taken: `UpperTable` (§8.3) |
| Pre-made rolls for training | Taken as the Duplicate mode (§7.3) |

---

## 12. Reference: combination difficulty

The probability of making a combination in one turn (3 rolls), playing only for it with a
simple greedy strategy. Monte Carlo, 200,000 turns; optimal play gives slightly more.

| Combination | Probability | Score |
|-------------|-------------|-------|
| Three of a Kind | ~74% | sum |
| Small Straight  | ~59% | 30 |
| Full House      | ~35% | 25 |
| Color Full House | ~72.9% | 15 |
| Flush (any color) | ~30% | 35 |
| Flush (a given color) | ~17.4% | 35 |
| Four of a Kind  | ~29% | sum |
| Large Straight  | ~25% | 40 |
| Yacht           | ~4.6% | 50 |
| Color Yacht     | ~0.09% | +100 |

A Flush of a **given** color and Color Full House were measured by the simulator (step 006,
`npm run sim -- combos`): 200,000 turns each, holding the dice that already contribute (§8.5),
±0.2% at 95%. A Flush of a given color has an exact answer to check against: each die turns that
color within three rolls with probability 1 − (2/3)³, so (19/27)⁵ ≈ 17.3%. The same run gives
Yacht 4.5% ± 0.1%, matching the row above.

---

## 13. Open questions

**Rules**
1. Flush (c): strictly its own color (adopted) or any flush in any of the three boxes, as the
   source literally says?
2. Point values Flush 35, Color Full House 15, Color Yacht +100 — playtest.
3. ~~Tie — shared place or tie-break.~~ Resolved: shared place, 1, 1, 3 (§2.2).

**Modes**
4. ~~Number of players in Free game (adopted: 1–4).~~ Resolved: one or two people, no bots (§7.1,
   D-042).

**Opponent logic**
5. Randomness layer 4 (tilt, complacency) — decide after playtesting. Whether to show the
   bot's mood and quirks in the UI.
6. ~~Color, second evaluation level: factorization or sampling — by measurement.~~ Resolved:
   neither — `E_2` is computed exactly (§8.4, `DECISIONS.md` D-012).
7. ~~Decision time budget and target platform.~~ Resolved: the pace of the bot's turn, 100 ms the
   target for a warm decision, measured on desktops and phones (§8.10, `DECISIONS.md` D-031).
8. ~~Names and looks of the seven opponents.~~ Resolved: names — `DECISIONS.md` D-003,
   portraits — `UI.md` §3.
9. ~~Rename the Yahtzee box to Yacht.~~ Resolved: `DECISIONS.md` D-005.
10. Risk inside `E_2` (§8.4): the mean `μ` of the chosen mask (adopted for now) or its
    `μ + λσ` — revisit in calibration.

---

## Appendix A. Yatzy (Scandinavian variant) — for reference

Not one of our modes.

- Same upper section, bonus **+50** at ≥ 63.
- 15 boxes, **no** Joker, **no** Yacht bonus.

| Box | Requirement | Score |
|-----|-------------|-------|
| One Pair        | 2 of one face | sum of those 2 |
| Two Pairs       | 2 different pairs | sum of those 4 |
| Three of a Kind | 3 of one face | sum of those 3 |
| Four of a Kind  | 4 of one face | sum of those 4 |
| Small Straight  | exactly 1-2-3-4-5 | 15 |
| Large Straight  | exactly 2-3-4-5-6 | 20 |
| Full House      | 3 + 2 | sum of all |
| Chance          | none | sum of all |
| Yatzy           | 5 of one face | 50 |

## Appendix B. Earlier Color mode variant (`yahtzee.md`, 15 boxes)

For reference, not in effect.

- 13 Classic boxes + **Flush** (5 of one color, 35) + **Straight Flush** (Large Straight of
  one color, 100).
- Joker does **not** extend to Flush / Straight Flush.
- Color Yacht bonus **+200** every time, even with Yacht = 0.
- Maximum without bonuses: **510**. Straight Flush ~1.7% per turn.

## Appendix C. History and names — for reference

Our game belongs to the "five dice, up to three rolls per turn, a card of combinations"
family. The name **Yacht Dice Game** (`DECISIONS.md` D-004) comes from the earliest known
game of the family, which has no owner.

### C.1 Yacht

- Known since at least **1938**: described in Clement Wood, Gloria Goddard,
  *The Complete Book of Games* (Halcyon House, New York, 1938). Author unknown.
  A contemporary of **Crag**, a similar three-dice game.
- Public domain.
- 12 turns, up to three rolls per turn, 12 boxes:

| Box | Requirement | Score |
|-----|-------------|-------|
| Ones … Sixes    | none | sum of dice of that face |
| Full House      | 3 of one face + 2 of another | sum of all 5 |
| Four of a Kind  | ≥ 4 of one face | sum of those 4 |
| Little Straight | exactly 1-2-3-4-5 | 30 (depends on rule variant) |
| Big Straight    | exactly 2-3-4-5-6 | 30 (depends on rule variant) |
| Choice          | none | sum of all 5 |
| Yacht           | 5 of one face | 50 |

Requirement not met — 0. Maximum — **297** (with straights at 30).

Differences from our Classic (§4): no upper bonus, no Three of a Kind, no bonus for a repeat
Yacht and no Joker rule; the straights are two boxes for specific sequences rather than
"4 in a row" / "5 in a row"; Full House scores the sum of the dice instead of 25; Four of a
Kind scores the sum of the four, not all five.

### C.2 Yahtzee

- A commercial version of Yacht: released in **1956** by the Edwin S. Lowe company.
  According to legend, the game was invented by a Canadian couple who played it on their
  yacht — hence "The Yacht Game".
- In 1973 Milton Bradley bought E. S. Lowe; in 1984 Hasbro bought Milton Bradley.
  "Yahtzee" is a Hasbro trademark.
- What it added to Yacht: Three of a Kind, Full House for a fixed 25, Small Straight as any
  4 in a row, the +35 upper bonus, a bonus for a repeat Yahtzee, the Joker rule. These rules
  form the basis of our Classic.
- In our game the "5 of a kind" box and its bonuses are named after the original game:
  **Yacht**, Yacht bonus, Color Yacht (`DECISIONS.md` D-005).

### C.3 Related games

| Name | Where it is played | Notes |
|------|--------------------|-------|
| Yacht | English-speaking countries | the original game (C.1), public domain |
| Yahtzee | USA and many other countries | commercial version (C.2), Hasbro trademark |
| Yatzy | Scandinavia | 15 boxes: pairs, two pairs, fixed straights; +50 bonus (Appendix A) |
| Kniffel | Germany | commercial edition (Schmidt Spiele), rules close to Yahtzee |
| Generala | Latin America, Spain | 5 of a kind on the first roll — instant win |
| Poker Dice / Dice Poker | various countries | a broader family: poker hands on dice, usually with ranked hands and no scorecard |

These are close relatives, but their rules don't always match.

### C.4 Reliability

Taken from the Wikipedia article (§0.1): the year 1938 and the book, Crag, the Yacht table
and maximum, the differences between Yacht and Yahtzee, public domain status, the list of
relatives (Generala, Poker Dice, Yatzy). Everything else — 1956, E. S. Lowe, the yacht
legend, the chain of owners, Kniffel and Schmidt Spiele, the Generala rule — is general
knowledge not verified against that article. Check against primary sources before using it
in game texts or the store description.
