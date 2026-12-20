# 032-name-fit — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit | — | nothing: no logic |
| 2 Component | `BattleScreen.test.ts`: the opponent still has a portrait and a column named for it (unchanged; still passes without the head's portrait) | a panel or column lost |
| 3 Fault injection | — | nothing: no failure path |
| 4 Acceptance | `layout.spec.ts`: for each of the seven, the total set to the widest three digits ("888"), the name's text inside its box and clear of the total; the card's head names it uncut — at a phone and full screen, in Chromium and WebKit | the text really fitting in both engines' fonts — jsdom has no layout |

**Expected values.** Three digits is the widest a total reaches in practice (Color's best is in the
hundreds); the digits are tabular, so "888" is as wide as any.

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | The failing end-to-end test | `test:e2e` red on a phone for the panel, everywhere for the head |
| 2 | The sketches (`BotTurn`, `Game`, `FaceToFace` panels; the heads in `Scorecard`, `End`, `EndBest`, `DeskGame`, `DeskBotTurn`, `DeskEnd`, `DeskEndBest`); `UI.md`; the canvas republished | the canvas shows it |
| 3 | `OpponentPanel`, `PlayerPanel`, `ScoreCard` | the test green |
| 4 | The README's screenshots retaken from a fresh build | read through |
| 5 | D-062, `BUILD-PLAN.md` §4, `STATE.md`, the summary and the index | read through |

## Gate

`npm run verify`.

## Risks

- **The phone's match screen grows** by the panel's second line (~8 px): the phone page scrolls
  already; the fit tests say if anything is pushed out.
