# 025-opponents — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`: unit 732, integration 294, e2e 114 + 34
skipped by design; `opponents.spec.ts` in Chromium and WebKit at both sizes)  ·  **Commits:** one
named `025-opponents`
**Capability advanced:** `APP-MATCH` — the menus' Opponents (D-050); your record is `SAVE`'s data. On
https://home.gekht.us/e/yacht/; the user played it (2026-12-13): it works.

## What shipped

- **The screen** (`menu/Opponents.svelte`, UI.md 1g, 1f): the one shown — portrait, name, role, tiers,
  how they play (`how.<id>`, from `GAME-DESIGN.md` §9.2, no quirk named), your record against them
  (Battle and Duplicate × Classic and Color: won–lost[–drawn] and your best, or "no game yet"), Battle →
  and Duplicate → to the new game; the seven to choose from. A phone: the card above the seven; full
  screen: the seven on the left. From the menu's Opponents and full screen's "Your record against each".
- **The record** (`GAME-DESIGN.md` §7.5): `save/results.ts` — per opponent and row, won, lost, drawn,
  best; `parseResults` checks storage's data whole. Kept under the store's `results` key;
  `ResultBook` in `scoreKeeper.ts`, written by the same keeper at a match's end as the high scores —
  the outcome by the standings, once a match.
- `navigation.ts`: `opponents`, `showOpponent`, `playOpponent`; `main.ts` reads the three stores at once.
- Tests: unit `results`, navigation; integration `scores.test.ts` (the keeper's outcome), `Opponents.test.ts`;
  e2e `opponents.spec.ts`.

## Deviations from the design

- None.

## What this step proved

- A Battle's outcome and total reach the opponent's record once and survive a reload, in Chromium and
  WebKit at both sizes.

## Deferred

- Clearing the record — with Settings (026), if the user wants it.

## For the next step

- Settings: its items the user's to choose — the bot's pace, the hints, the key line, the data
  (clear the high scores, the record, the kept match), About.
