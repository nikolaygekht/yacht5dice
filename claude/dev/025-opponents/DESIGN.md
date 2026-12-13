# 025-opponents — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The Opponents screen (D-050): the seven, one chosen at a time — who they are, their tiers, how they
play, your record against them — and a Battle or a Duplicate started from it. The record (`GAME-DESIGN.md`
§7.5) is kept on the device from every finished match against a bot. **Verified by** e2e in Chromium
and WebKit at both sizes: a Battle played to its end shows on the Opponents screen as won or lost
with its total, still after a reload; Duplicate → from the card opens the new game on Duplicate
against that opponent.

**Capability:** `APP-MATCH` (`BUILD-PLAN.md` §4), the menus' Opponents; the record is `SAVE`'s data
·  **Governing sections:** `GAME-DESIGN.md` §7.5, §9 / `UI.md` 1g, 1f / D-050

## Not in this step

- A quirk's trigger in words (D-033, D-035).
- Clearing the record — with Settings (026), if the user wants it.
- Settings, Rules.

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `app/src/save/results.ts` | Entity | `Results` — per opponent and row (`battle.classic` … `duplicate.color`): won, lost, drawn, best; `addResult`; `parseResults` checks storage's data whole | data from storage is untrusted |
| `app/src/save/MatchStore.ts` | Boundary | A third key, `results` | |
| `app/src/save/scoreKeeper.ts` | Controller | `ResultBook` beside `ScoreBook`; the keeper, at a match's end, records the high score and — against a bot — the result: the person's outcome by the standings and total | once a match, as now |
| `app/src/menu/Opponents.svelte` | Boundary (view) | The screen: the chosen one's card, the seven to choose from, Battle → and Duplicate → | a phone: card above the grid; full screen: grid left, card right |
| `app/src/navigation.ts` | Entity | An `opponents` screen with the one chosen; `newGame` from it on Battle or Duplicate against them | |
| `app/src/menu/MainMenu.svelte` | Boundary (view) | Opponents enabled; full screen's "Your record against each" opens it | |
| `app/src/strings/en.ts` | — | How each plays (`how.<id>`), the record's words | |
| `app/src/App.svelte`, `app/src/main.ts` | Boundary / root | The results read with the rest before the menu shows; the screen | |

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| storage | `Store<StoredResults>` | in memory; `fake-indexeddb` | the screen, the keeper, the round trip |
| the page | the browser | Playwright | the gate |

## Decisions

- **One keeper at the match's end** records both books: the same once-a-match rule (023) holds for
  both, and a second subscription would repeat it.
- **The outcome from the view's standings** (`view.outcome`, §2.2): a draw when the totals tie.

## Open questions

- None — the sketches' review may add some.
