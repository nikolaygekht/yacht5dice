# 016-modes — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | engine `firstSeat`: the same seed gives the same seat; a seat in range; over 10,000 seeds each of two seats first in 50 % ± 1.5 % (3σ, σ = 0.5 %). `lineUp`: names, Duplicate, `inTurnOrder` rotates face to face only. `setup`/`navigation`: players, names, Duplicate available, Next for Duplicate. `matchView`: "me" is the person on turn, the "+N" in their column; Battle unchanged | the rules without a DOM |
| 2 Component (jsdom) | `MatchSession`: a face to face match alternates and ends; Play again draws the order again. A Duplicate against Margo: her card equals the engine's played directly for the same seed and moves; each round's first roll is the same for both. The screen: two named panels and columns; "Ben moves first"; the end names the winner. The new game: face to face with names → a match with those names | the session and the screen with two people, and Duplicate wired |
| 3 Fault injection (jsdom) | Names empty or only spaces → "Player 1/2"; longer than 16 → cut. In Duplicate the bot's question never holds the person's current turn (its view of the person is the card at the round's start) | what a normal game does not produce |
| 4 Acceptance (Playwright) | `modes.spec.ts`, Chromium and WebKit at both sizes: a Duplicate against Margo from the menus to the end, her card equal to Node's for the same seed and moves (the harness of `battle.spec.ts` with Duplicate); face to face Anna and Ben to the end, turns alternating, the winner named. Step 7: face to face with two names of 16 wide letters — the page no wider than the viewport, each total inside its panel; on a phone, Duplicate through the menus — the opponent hidden on the first step, shown after Next with "Start duplicate", hidden again after Back, the match a Duplicate | the real build, the worker, both engines; CSS layout, which jsdom does not do |

**Expected values.** The draw's bound is derived from its precision, not rounded (3σ of a fair
coin over 10,000 seeds). The bot's card in Duplicate comes from the engine played directly in Node,
an independent path from the worker. The rest are invariants.

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The sketches.** The new game: solo / face to face with two names, Duplicate available. A face to face match (phone, full screen) with "moves first" on the first turn. The old boards' bubbles removed. The canvas republished | the user's review |
| 2 | **The engine's draw.** `firstSeat`, `PURPOSE.order` | layer 1 green |
| 3 | **What the modes mean.** `lineUp`, `setup`, `navigation`, `matchView`, the strings | layer 1 green; 010–015's tests green |
| 4 | **The session.** Turn order per match; Duplicate | layers 2–3 for the session green |
| 5 | **The screens.** The new game's players and names; panels, columns, the first-move line, the end | layers 2–3 green; by eye at 390, 960×655, 1440 |
| 6 | **Acceptance.** `modes.spec.ts` | `npm run verify`; the user plays it by hand |
| 7 | **The review's findings on 016** (`CODEX-REVIEW.md` #2, #3, #9). Names of 16 wide letters face to face on a phone: the page fits, each total inside its own panel — the name column shrinks and the name is cut with an ellipsis, whole in its `title`. Duplicate on a phone: the opponent only on its own step, one derived value for which panes a phone shows, its Start saying "Start duplicate". `uniformBelow` refuses a bound that is not an integer 1 … 2³² before it draws | the e2e for the long names and for Duplicate through the menus red before the fix and green after; `uniformBelow`'s bounds in layer 1; `npm run verify` |

## Gate

`npm run verify` — with `modes.spec.ts` in Chromium and WebKit.

## Risks

- **"The person is seat 0"** runs through 010–015's view and screens. Making it "the person on
  turn" could change Battle. 010–015's tests unchanged are the check, plus Battle by eye.
- **Duplicate through the worker.** The question's encoding was proved for Battle (011, 012). If
  the round-start cards (`Match.opponentsOf`) do not survive the wire, the e2e card comparison
  shows it.
