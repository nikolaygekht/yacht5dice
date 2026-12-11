# 015-menus — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`; `menu.spec.ts` in Chromium and WebKit
at both sizes, and at 960×655 and 959×655)  ·  **Commits:** the one commit named `015-menus`
**Capability advanced:** `APP-MATCH` — still in progress. The menus are done for the solo Free game
and Battle; Duplicate and Free game for several are 016 (D-040).

## What shipped

- **The rules** (D-040, D-041). 015 is the menus, and 016 is Duplicate and Free game for several
  seats, sketched first; the PWA is 017. P-4 is adopted. Every item of the sketched menu is shown
  and the ones with nothing behind them are disabled, "soon"; Quit is dropped. The opponents show
  their tier per rules (basic, strong, top), not 1–7 levels, and a description, not a line. Leaving
  a match asks first (Stay focused, Esc stays), and at the end Menu goes straight back. A bare
  address opens the menu; `rules`, `seed` or `opponent` open their match directly.
- **Entities:** `menu/setup.ts` (the choice, its defaults Battle · Classic · Timmy, the line-up),
  `menu/opponents.ts` (tiers from the engine's roster), `navigation.ts` (the screens and the moves
  between them). `launch.ts` decides menu or match. `selection.ts`: Esc asks for the menu from
  anywhere but the card.
- **The session per match:** `MatchSession.close()` — a left match plays no step more, asks the
  decider nothing more, tells no one. The root's `play(setup)` makes a session per match over the
  one worker and decider.
- **Screens:** `MainMenu`, `NewGame` (one screen on full screen, two steps on a phone, by CSS),
  `OpponentChoice`, `LeaveMatch` (a native modal `<dialog>`), `Logo`, `Soon`; Menu in the match's
  header and beside Play again. `App` routes the screens; D-026's window keys act on the match only,
  with no question open. The "soon" look is `--off`, `--off-line`, `--soon` (`UI.md` §4).
- **Sketches:** the menu boards changed to all of the above, two new boards for the question
  (Phone 4c, Full screen 3c), the gallery with tiers; the canvas republished.
- **Tests:** unit — `setup`, `opponents` (tiers written by hand from `GAME-DESIGN.md` §9),
  `navigation`, `launch`, Esc in `selection`. Integration — the menus wired to the session (`Menus`),
  the left session's faults (a pending decision, a pending beat, a new match right after). e2e —
  `menu.spec.ts`: from `./` a solo Color match and a Battle against Margo to their end, leaving by
  Menu and by Esc, the menu and the new game at 960×655 and 959×655; `start.spec.ts`: a bare
  address shows the menu.

## Deviations from the design

- **The question answers at once**, on the button's click or on `cancel` for Esc, not on `close`.
  e2e found that Chromium fires `close` a task later: a key pressed in between found the question
  still open, and a late `close` could cancel a question asked anew.
- **jsdom has no `showModal()`:** `app/test/support/dialog.ts` stands in for it in the integration
  tests; Esc, the top layer and the focus are checked by e2e.
- **Tab in the question:** from Stay, Tab leaves the dialog first, so Shift+Tab is the way to Leave
  (the board says so).
- **The main menu's columns** were bounded around a `1fr` track — D-039's trap again, found at the
  user's 978 px — and became proportional with a floor.
- **Left out:** the opponents' tags of the sketch (rookie, loves colors…); the phone's legends are
  numbered as on full screen.
- **Esc** was a "does nothing" key in four tests from 010 and 012; they changed on purpose, and the
  new meaning has tests of its own.

## What this step proved

- In Chromium and WebKit, at 390×844 and 1440×900: the menus lead to a solo match and a Battle and
  back; the question keeps or leaves the match by pointer and by keyboard (Stay focused, Esc and
  Enter stay, Shift+Tab then Enter leaves).
- At 960×655 and 959×655 nothing scrolls sideways and the new game starts.
- A left match's bot stops: no decision is asked after `close()`, a late answer is dropped.
- Break-the-code: the session's `live()` without `close` turns 3 layer-3 tests red; the window keys
  on with the question open turn 1 red.

## Deferred

- **Duplicate and Free game for several** — 016 (D-040).
- **Continue game, High scores** — `SAVE`; **Opponents, Rules, Settings** — not scheduled.
- **The browser's Back button**, remembering the last choice — not in the history, not saved.
- **Two behaviours shown to the user and kept as built:** Esc at the match's end goes straight to
  the menu, and a bot's turn plays on behind the open question.

## For the next step

- A new mode is a `MenuMode` made `available` in `setup.ts` and a line-up in `lineUpOf`; the menus
  already show both.
- The phone layout of a new screen is a column of at most 560 px (D-039); the full screen is
  measured at 960×655.
