# 031-menu-credits — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit | — | nothing: no logic, a line of markup |
| 2 Component | `Menus.test.ts`: the menu shows both links, each with its address, a new tab and `noopener` | a wrong address, a link that would navigate the game away |
| 3 Fault injection | — | nothing: no failure path (offline, the tab fails, not the game) |
| 4 Acceptance | `menu.spec.ts`: the line visible on a phone and on full screen, in Chromium and WebKit; the existing fit at 655 px high still passes | the line really shown, and the menu still fitting |

**Expected values.** The addresses are the repository's (`git remote`, public, D-057) and the site's
(D-056); the words are the user's request.

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | The sketches `Main.dc.html`, `DeskMenu.dc.html` with the line; `UI.md`; the canvas republished | the canvas shows it |
| 2 | The strings and the line in `MainMenu.svelte`; the component test | `npm run test:integration` |
| 3 | The end-to-end test, the README line | `npm run test:e2e` |
| 4 | D-061, `BUILD-PLAN.md` §4, `STATE.md`, the summary and the index | read through |

## Gate

`npm run verify`.

## Risks

- **The phone's menu no longer fits** its height — the end-to-end fit tests at 655 px say so; the
  line is one row of small type.
