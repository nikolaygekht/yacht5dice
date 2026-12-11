# 015-menus — state

Live during phase 6 only. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and
decisions to [`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** — (closed; `SUMMARY.md`)

## Done so far

- [x] step 1 — the sketches changed and the canvas republished (version `1797014061-5970`): tiers
  in place of the 1–7 levels, descriptions without lines, every menu item shown and the missing ones
  "soon", Duplicate and adding players "soon", "Free game", Menu active during a bot's turn, two new
  boards for the leave question (Phone 4c, Full screen 3c). Reviewed by the user: Quit dropped, the
  rest as sketched (D-041)
- [x] step 2 — `setup`, `opponents`, `navigation`, `launch` (`start`), Esc in `selection`, the
  strings; unit 610 green
- [x] step 3 — `MatchSession.close()`; the root's `play` factory; the left session's faults (a
  pending decision, a pending beat, a new match right after) green
- [x] step 4 — `MainMenu`, `NewGame`, `OpponentChoice`, `LeaveMatch`, Menu in the match; `App` on
  `navigation`; integration 224 green. By eye in Chromium at 390×844, 960×655, 978×655 and 1440×900:
  the menu, the new game, the phone's opponent step, the question (Stay focused, Esc closes); nothing
  scrolls sideways, Start in view
- [x] step 5 — `menu.spec.ts` and `start.spec.ts`; `npm run verify` green (unit 610, integration
  225, e2e 64 + 20 skipped by design); the menu spec 5 times in a row, 90 of 90. Break-the-code
  checks: the session's `live()` without `close` (3 layer-3 tests red), the window keys on with the
  question open (1 red). The user played it by hand and asked for the commit

## Measurements

Coverage (`npm run coverage`) of the changed files, statements / branches: `menu/` 100 / 79 (the
branches missed are template ones — a keyed `#each`, a portrait's size); `navigation.ts`,
`launch.ts`, `setup.ts`, `opponents.ts`, `LeaveMatch.svelte`, `OpponentChoice.svelte` 100;
`App.svelte` 98.6 / 87.8; `MatchSession.ts` 96 / 84; `selection.ts` 98.5 / 94.6. Mutation testing
is periodic (D-018): the next run takes in `navigation.ts` and `MatchSession.ts`.

## Deviations from the plan

- **The question answers at once, not on `close`** (DESIGN.md, the dialog's decision updated).
  e2e found it in Chromium: `close` comes a task later, so an Esc or Enter right after found the
  question still open, and a late `close` could cancel a question asked anew.
- **jsdom has no `showModal()`**: `app/test/support/dialog.ts` stands in for open, close and the
  close event in the integration tests; Esc and focus are left to e2e.
- **The opponents' tags** of the sketch (rookie, loves colors…) are left out: the card shows the
  description and the tiers. They can come with the Opponents screen.
- **Esc** was a "does nothing" key in four tests from 010 and 012. They were changed on purpose
  (D-041), and the new meaning has tests of its own.
