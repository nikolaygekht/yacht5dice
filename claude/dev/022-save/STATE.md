# 022-save — state

Live during phase 6 only. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and
decisions to [`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** —

## Done so far

- [x] step 1 — the sketches and the canvas republished (version `1797115218-b247`): Phone 1d
  (`MainContinue.dc.html`), Phone 2b (`NewGameAsk.dc.html`), Full screen 1c
  (`DeskMenuContinue.dc.html`), Full screen 2b (`DeskNewGameAsk.dc.html`); the leave boards
  marked superseded; `UI.md`. Checked before the design: the dice come from a stream in the order
  they are asked for, so a record must keep each roll's held dice — and then replays exactly.
  Reviewed by the user: as drawn
- [x] step 2 — `save/record.ts` (`MatchRecord`, `Act`, `parseRecord`), `save/replay.ts` (`replay`,
  `keptOf`); layer 1 red first: replayed at every point of whole matches — Classic solo, Color face
  to face, Classic Battle, Color Duplicate — the same cards, turn, dice and holds; refused actions
  throw; each malformed field refused
- [x] step 3 — `MatchSession` records every action (`acts`), starts from `acts` and plays on a due
  bot turn; `BotTurnPlayer` tells each roll's kept dice. `keptSession.test.ts`: the same screen as
  the session taken from, in Battle and Duplicate; kept in Margo's turn, the cards equal the engine's
  unbroken. Break-the-code: the bot's kept dice told as none turns the screen test red
- [x] step 4 — `save/MatchStore.ts` (`idbStore`, `NO_STORE`; `fake-indexeddb` added), `save/keeper.ts`;
  `store.test.ts`: the round trip, a new connection, persist asked once; the keeper after each
  action, nothing kept at the end; failing storage never stops the game
- [x] step 5 — navigation without the leave question (`continueMatch`, `start(screen, kept)`,
  `cancelStart`, `menu`); `LeaveMatch.svelte` gone, `NewGameQuestion.svelte`; Continue in the menu,
  the dropped line; `keptMatch` in the strings; `App` keeps every session, `main.ts` reads the kept
  match before mounting. Menus' and Pwa's tests changed where D-047 changes them
- [x] step 6 — `save.spec.ts`: a solo match reopened offline continues from the same roll to the
  end; a Battle reopened in Margo's turn — her card Node's. `menu.spec.ts`: Menu, Esc and Tab-to-Menu
  go straight to the menu, Continue brings the match back. `npm run verify` green (unit 677,
  integration 274, e2e 100 + 28 skipped by design)
- [x] step 7 — put on https://home.gekht.us/e/yacht/ (checked there: a roll kept, the page opened
  again, Continue with the same dice). Closed and committed at the user's word before their play by
  hand, on a tablet, later; a second commit if it finds something. The user played it on
  2026-12-13: restoring a match works, nothing to fix

## Deviations from the plan

- **The app mounts after the kept match is read** (one IndexedDB read): the menu never shows
  without its Continue, and a quick Start cannot replace a match not yet known. Keys pressed before
  the first screen are lost — three e2e tests that pressed keys right after loading now wait for the
  screen, as a person does.
- **Opening a match by its address replaces the kept one** (D-047): a reload of such an address
  starts it again; the e2e reopen through the bare address, as the menus do.
