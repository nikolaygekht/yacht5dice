# 027-rules — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | `rulesText`: every box has an example, its dice fit the box (the engine scores it above 0, a flush's dice its color), its score the engine's; each number in the lines is the config's — the turns, the upper bonus's threshold and points, the Yacht bonus, the Color Yacht bonus only in Color; a config with other numbers gives other lines. `navigation`: Rules from the menu, the switch, Back | the rules |
| 2 Component (jsdom) | The screen: Classic first — 13 boxes, no color box, no Color Yacht bonus; Color — 17 boxes, the colors, the bonus. The menu: no item "soon" | the wiring |
| 4 Acceptance (Playwright) | `rules.spec.ts`: Rules from the menu; Color adds Red Flush; Menu back | the real page |

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The sketches.** Phone 1j, 1k, Full screen 1h; Rules enabled in the menus; `UI.md`; republished | the user's review |
| 2 | **The lines.** `rulesText.ts` | layer 1 red first |
| 3 | **The screen.** `Rules.svelte`, navigation, the menu, the strings | layers 1–2 |
| 4 | **Acceptance.** `rules.spec.ts` | layer 4 |
| 5 | **Close.** `npm run verify`; on the website; `SUMMARY.md`, README, `BUILD-PLAN.md` §4 | the gate |

## Gate

`npm run verify` with `rules.spec.ts` in Chromium and WebKit.
