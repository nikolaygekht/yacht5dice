# 025-opponents — state

Live during phase 6 only. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and
decisions to [`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** —

## Done so far

- [x] step 1 — D-050, `GAME-DESIGN.md` §7.5; Phone 1g (`OpponentsScreen.dc.html`), Full screen 1f
  (`DeskOpponents.dc.html`); Opponents enabled in the six menu boards, full screen's "Your record
  against each" a link; `UI.md`; republished (`1797193188-f7db`). Reviewed by the user: as drawn
- [x] step 2 — `save/results.ts` (`resultRowOf`, `addResult`, `parseResults`, `storedResults`; the tally
  `Tally`); layer 1 red first (20 tests)
- [x] step 3 — the store's `results` key; `ResultBook` beside `ScoreBook`; `keepScores` records the
  outcome against a bot by the standings with the total, once a match. `scores.test.ts`: the three
  keys side by side, a Battle against the Magister counted, Free game against no one
- [x] step 4 — `Opponents.svelte`, `navigation` (`opponents`, `showOpponent`, `playOpponent`, `back`),
  Opponents and full screen's "Your record against each" in the menu, `how.*` and the record's
  strings; `main.ts` reads the three stores at once. `Opponents.test.ts`; the menu's test where D-050
  enables Opponents
- [x] step 5 — `opponents.spec.ts`: a Battle against Timmy to its end, the record after a reload,
  Duplicate → on Duplicate. Screenshots looked at: 1440×900, 390×844
- [x] step 6 — `npm run verify` green at the first run (unit 732, integration 294, e2e 114 + 34
  skipped by design); on https://home.gekht.us/e/yacht/

## Measurements

Coverage on the files changed: `results.ts`, `navigation.ts` 100%; `Opponents.svelte` 100% lines;
`scoreKeeper.ts` 100% lines, 88% branches (a view with no person, and no store — neither happens);
`MainMenu.svelte` 100% lines. Mutation: `results.ts` joins the next periodic run (D-018).

## Notes for the next session

## Deviations from the plan

## Blockers
