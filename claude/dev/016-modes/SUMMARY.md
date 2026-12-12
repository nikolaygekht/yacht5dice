# 016-modes — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`: unit 631, integration 234, e2e 78 +
22 skipped by design; `modes.spec.ts` in Chromium and WebKit at both sizes)  ·  **Commits:** the one
commit named `016-modes`
**Capability advanced:** `APP-MATCH` — still in progress. Every mode is played: solo, face to face,
Battle, Duplicate. The code review's app findings are 019 and 020 (D-043).

## What shipped

- **The rules** (D-042): at most two players. Free game is one person alone or two people face to
  face on one device, names typed, who moves first drawn from the match seed, no pass screen;
  Duplicate against a bot, the same rolls for both, the bot seeing the person's card only as at the
  round's start (`GAME-DESIGN.md` §7.1–7.3, §8.1).
- **Engine:** `firstSeat(seed, seats)` in `match/order.ts` with its own `PURPOSE.order`;
  `uniformBelow` refuses a bound outside 1 … 2³² before it draws (review #9).
- **App entities:** `lineUp` (a person's name, Duplicate, `inTurnOrder`), `setup` (solo or face to
  face, the two names, `nameOf`, Duplicate available), `navigation` (`choosePlayers`, `chooseName`,
  Next for Duplicate), `matchView` (`me` is the person on turn, `faceToFace`). The session puts each
  match in its own turn order, drawn again on Play again.
- **Screens:** the new game with Solo / Face to face and the names; Duplicate in two steps on a phone
  like Battle, read from one derived value, `data-shows`, with "Start duplicate →" (review #3); a
  panel and a card column per person, the first move said, the tray naming whose turn, the end naming
  the winner. A long name is cut with an ellipsis and whole in its `title`, so the total keeps its
  room (review #2). `?mode=duplicate` with `opponent` opens a Duplicate from the address.
- **Sketches:** the new game and two face to face boards (Phone 4d, Full screen 3d); the speech
  bubbles 015 missed removed; the canvas republished. `UI.md`: Start duplicate, the cut name.
- **Tests:** unit — `firstSeat` (fair within 50 % ± 1.5 % over 10,000 seeds; more than 2³² seats
  refused), `uniformBelow`'s bounds, `lineUp`, `setup`, `navigation`, `matchView`. Integration — the
  session face to face and in Duplicate (Margo's card equal to the engine's played directly), the
  screens, `data-shows` for Duplicate and Free game. e2e — `modes.spec.ts`: a Duplicate against
  Margo to the end, her card Node's and her first roll the person's; face to face from the menus to
  the end; two names of 16 wide letters fitting the page, the panels, the card and the end; Duplicate
  through the menus on a phone.

## Deviations from the design

- **The engine's Free game is unchanged** — one to four seats, bots allowed: the engine's tests and
  regression snapshots play a bot alone in it. The game offers only solo and face to face.
- **The speech bubbles** were still on four boards; 015's search had missed them. Removed here.
- **A code review** of the working tree before the commit
  ([`CODEX-REVIEW.md`](CODEX-REVIEW.md), Codex, 2026-12-12) found three faults in this step — #2,
  #3, #9 — fixed here as PLAN step 7, each red first. The rest of the review is D-043's steps
  017–020.

## Left for later

The review's other findings and recommendations: 017 the simulator (done), 018 `Bot.#decide`, 019
the match's turn, 020 the line-up (D-043). The PWA is 021.
