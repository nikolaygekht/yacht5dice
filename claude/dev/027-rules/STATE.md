# 027-rules — state

Live during phase 6 only. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and
decisions to [`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** —

## Done so far

- [x] step 1 — D-052; Phone 1j (`RulesScreen.dc.html`), 1k (`RulesColor.dc.html`), Full screen 1h
  (`DeskRules.dc.html`); Rules enabled in the six menu boards; `UI.md`; republished
  (`1797197916-eda3`); the user asked for each combination shown on dice — an example per box,
  republished (`1797199488-3760`); the Joker unclear to the user — it became a rule change, step 028
  (D-053); the Joker's section rewritten for the free Joker, republished (`1797200356-0bdb`). Reviewed
  by the user: as drawn
- [x] step 2 — `menu/rulesText.ts`: `examples` (fixed dice, scored by the engine's `scoreFor` on an
  empty card), `jokerExample`, `rulesNumbers` (the turns, the bonuses; the Joker's examples scored on a
  card with Yacht 50). `rulesText.test.ts`: every example fits its box, a flush in its color, the
  config's numbers, another config other numbers
- [x] step 3 — `menu/Rules.svelte`, `menu/DiceExample.svelte` (still dice, the match's look — not the
  match's `Die`, a button with a hold), navigation (`rulesScreen`, `showRules`), Rules in the menu —
  nothing "soon" left; the strings. `Rules.test.ts`; the menu tests
- [x] step 4 — `rules.spec.ts`: Classic's 13 boxes with examples, Color's 17, nothing sideways at
  960×655; `menu.spec.ts` no longer finds a "soon". Screenshots: 1440×900, 390×844
- [x] step 5 — `npm run verify` green with 028 (unit 757, integration 306, e2e 128 + 36 skipped by
  design); on https://home.gekht.us/e/yacht/; `SUMMARY.md`, README, `BUILD-PLAN.md` §4

## Measurements

`rulesText.ts`, `Rules.svelte`, `DiceExample.svelte`, `navigation.ts` under tests of their layer.
Mutation: `rulesText.ts` joins the next periodic run (D-018).

## Notes for the next session

## Deviations from the plan

- **The Joker's words waited on a rule change** (028, D-053): the user found the old Joker illogical.
- **`DiceExample.svelte`**, not the match's `Die`: that is a button with a hold.

## Blockers
