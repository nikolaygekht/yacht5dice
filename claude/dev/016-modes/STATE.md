# 016-modes — state

Live during phase 6 only. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and
decisions to [`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** —

## Done so far

- [x] step 1 — the sketches changed and the canvas republished (version `1797028392-3e69`): the new
  game with Solo / Face to face and two name fields, Duplicate available; two new boards, Phone 4d
  and Full screen 3d. Reviewed by the user
- [x] step 2 — engine `firstSeat`, `PURPOSE.order`; over 10,000 seeds within 50 % ± 1.5 %
- [x] step 3 — `lineUp` (names, Duplicate, `inTurnOrder`), `setup` (players, names, `nameOf`),
  `navigation` (`choosePlayers`, `chooseName`, Next for Duplicate), `matchView` (`me`,
  `faceToFace`), the strings; unit 628 green
- [x] step 4 — the session plays each match in its own turn order (drawn again on Play again);
  Duplicate against Margo equals the engine played directly; the bot's question holds the person's
  card as at the round's start
- [x] step 5 — the new game (Solo / Face to face, names), a panel and a column per seat, the first
  move said, the tray naming whose turn, the end naming the winner; integration 233 green. By eye in
  Chromium at 390×844, 978×655 and 1440×900
- [x] step 6 — `modes.spec.ts`: a Duplicate against Margo to the end (her card equals Node's, her
  first roll the person's), face to face from the menus to the end; `npm run verify` green (unit
  629, integration 233, e2e 72 + 20 skipped by design). Break-the-code: Duplicate mapped to Battle's
  rules turns 2 session tests red; no draw turns 4 red. Waiting for the user to play it by hand
- [x] step 7 — the review's findings on 016 (`CODEX-REVIEW.md`). #9: `uniformBelow` refuses a bound
  outside 1 … 2³² before drawing (the test hung before the fix). #2: two names of 16 wide letters
  widened the phone's page to 490 px; the name now shrinks and is cut, whole in its `title` — the
  e2e checks the panels, the card and the end in both engines at both sizes. #3: the new game's
  layout reads one derived value, `data-shows` (`choose` / `who` / `both`), so Duplicate is two
  steps on a phone like Battle; its Start says "Start duplicate →" (the e2e was red on the first
  step's hidden opponent). `npm run verify` green (unit 631, integration 234, e2e 78 + 22 skipped by
  design); the card's and the end's long names looked at in screenshots at 390 and 1440. The user
  played it by hand on 2026-12-11, before step 7, and found it good; step 7 is checked by its e2e
  and the screenshots

## Measurements

Coverage, statements / branches: `order.ts`, `setup.ts`, `navigation.ts`, `launch.ts`,
`PlayerPanel.svelte`, `MatchScreen.svelte` 100; `lineUp.ts` 93.8 / 90; `matchView.ts` 94.3 / 93;
`MatchSession.ts` 96 / 84; `ScoreCard.svelte` 100 / 95.7; `DiceTray.svelte` 100 / 88.5;
`NewGame.svelte` 98.9 / 80.4; `MatchEnd.svelte` 98.9 / 65.4 (the draw's and the solo end's branches
in a face to face run).

## Deviations from the plan

- **The speech bubbles were still on four boards** (Phone 4, Phone 6, Full screen 3 and 4) — 015's
  state said none were left, wrongly: its search looked for quotation marks, and these lines had
  none. Removed here; the last turn's summary stays (D-035).
- **The engine's Free game is unchanged** — still one to four seats, bots allowed: the engine's tests
  and regression snapshots play a bot alone in it. `GAME-DESIGN.md` §7.1 says so; the game offers
  only solo and face to face (the menus' `setup.ts`).
- **`?mode=duplicate`** joins the address's way into a match (D-041's rule): with `opponent` it
  plays a Duplicate. The e2e needs a fixed seed, which the menus do not give.
- **A per-seat scripted mode** (`scriptedSeats`) joined the test support for two people.
