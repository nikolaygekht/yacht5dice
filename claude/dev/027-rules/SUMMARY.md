# 027-rules — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify` with 028: unit 757, integration 306, e2e
128 + 36 skipped by design; `rules.spec.ts` in Chromium and WebKit at both sizes and at 960×655)  ·
**Commits:** one named `027-rules`, after `028-free-joker`
**Capability advanced:** `APP-SHELL` — the Rules screen (D-052); the main menu has no "soon" left. On
https://home.gekht.us/e/yacht/.

## What shipped

- **The screen** (`menu/Rules.svelte`, UI.md 1j, 1k, 1h): Classic | Color; a turn; the scorecard, every
  box with the card's own hint, five dice that fit it (`menu/DiceExample.svelte`, still dice in the
  match's look) and what they score; the bonuses; the free Joker (D-053) with five 4s in Sixes 30,
  Aces 5, Full House 25, Large Straight 40, Chance 20 — and where the +100 goes; the ways to play.
- **Every number from the rules** (`menu/rulesText.ts`): the examples scored by the engine's
  `scoreFor`, the Joker's on a card with Yacht 50; the turns and the bonuses from the config.
- Rules in the menu; navigation `rulesScreen`, `showRules`.
- Tests: unit `rulesText`, navigation; integration `Rules.test.ts`, the menu; e2e `rules.spec.ts`.

## Deviations from the design

- The examples on dice — asked for by the user at the sketch's review (D-052 amended).
- The Joker's section waited on a rule change: step 028 (D-053).
- `DiceExample.svelte`, not the match's `Die` (a button with a hold).

## What this step proved

- Every example's dice fit their box and their score is the engine's; another config gives other
  numbers.

## Deferred

- An interactive tutorial.

## For the next step

- The menu's last "soon" is gone; `Soon.svelte` is used only by the new game's mode cards.
