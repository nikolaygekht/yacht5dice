# 022-save — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`: unit 677, integration 274, e2e 100 + 28
skipped by design; `save.spec.ts` in Chromium and WebKit at both sizes)  ·  **Commits:** the one
commit named `022-save` (a second if the user's hands-on play finds something)
**Capability advanced:** `SAVE` — in progress: a match is kept; high scores are the next step (the
user's). On https://home.gekht.us/e/yacht/; the user's play by hand, on a tablet, still to come.

## What shipped

- **The rules** (D-047). One match is kept on the device after every action — each roll with the dice
  it kept, each write, the bots' too — so a page closed at any moment reopens at the same roll.
  Leaving asks nothing (D-041's question gone); Continue game is a plain item, enabled while a match
  is kept; a new game's Start asks first, "Start a new game? Your match in progress — Battle vs
  Margo, turn 8 of 13 — will be lost.", Cancel focused. A finished match is not kept. A record that
  no longer plays is dropped and the menu says so once. An address naming a match replaces the kept
  one.
- **The record and its replay:** `save/record.ts` — format 1: the setup, the seed, the actions;
  `parseRecord` checks storage's data whole. `save/replay.ts` plays the actions on a new match of the
  seed through the engine: the same dice (drawn from one stream in order, so the held dice are part
  of each roll), the same cards, and the bots' later moves the same as unbroken.
- **The session** records every action (`acts`), starts from a record and plays on a bot turn left
  due; `BotTurnPlayer` tells each roll's kept dice.
- **Storage:** `save/MatchStore.ts` — `idbStore` over IndexedDB (`persist()` asked at the first save),
  `NO_STORE`; `save/keeper.ts` saves after each action, clears at the end; storage that fails never
  stops the game. `main.ts` reads the kept match before mounting.
- **Screens:** `NewGameQuestion.svelte` (replacing `LeaveMatch.svelte`), Continue enabled, the
  dropped line; `navigation.ts` — `continueMatch`, `start(screen, kept)`, `cancelStart`, `menu`.
  Sketches: Phone 1d, 2b, Full screen 1c, 2b; the leave boards marked superseded.
- **Tests:** unit — replay at every point of whole matches in four modes, `parseRecord`, `keptMatch`,
  navigation. Integration — a session from a record in Battle and Duplicate, kept mid-turn of Margo's
  and equal to the engine unbroken; the store over `fake-indexeddb` and the keeper; the menus with a
  kept match. e2e — `save.spec.ts` (reopened offline, a Battle reopened in Margo's turn), `menu.spec.ts`
  (Menu, Esc, Tab-to-Menu straight to the menu, Continue back).

## Deviations from the design

- The app mounts after the kept match is read; keys pressed before the first screen are lost, and
  three e2e tests now wait for the screen before pressing keys.

## Left for later

- The user's play by hand on a tablet.
- High scores (`SAVE`'s other half), a step of their own.
- A new version could now be offered mid-match too, since the match survives a reload (D-045 keeps it
  on the menu for now).
