# 024-match-feedback — state

Live during phase 6 only. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and
decisions to [`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** —

## Done so far

- [x] step 1 — D-049; `DeskGame.dc.html` with one button (a box tapped again or a die held unchooses
  it), the three `DeskMenu*` boards with the tiers a line each; `UI.md`; republished
  (`1797192530-9110`)
- [x] step 2 — `selection.ts`: a second tap unchooses, a die unchooses; layer 1 red first
- [x] step 3 — `DiceTray` (Score / Roll / "Pick a box to score"), the phone's confirm only on a phone,
  `BotTurnPlayer`'s second beat after the first roll, `MainMenu`'s `tier.of` a line each. Tests: App
  (the one button), the bot's beats in `battleSession` and `BattleScreen`, Menus (the tiers); the
  screen tests take the first of the two confirms jsdom holds
- [x] step 4 — `minmax(min-content, 1fr)` for the first row, `contain: size` on the card pane;
  `layout.spec.ts` at 1400×315 and 1400×560 — run without the grid change, 1400×315 failed (the tray
  spilling below its column)
- [x] step 5 — `npm run verify` green at the first run (unit 709, integration 289, e2e 110 + 34
  skipped by design); on https://home.gekht.us/e/yacht/

## Measurements

No new module; the changed lines are each under a test of their layer. Mutation: not this step
(D-018).

## Deviations from the plan

- None.
