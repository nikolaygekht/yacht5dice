# 024-match-feedback — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md).

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | `selection`: the chosen box tapped again unchosen, the card in view; a die held or released unchooses it | the rule |
| 2 Component (jsdom) | The tray's button Score while a box is chosen, Roll once unchosen (box tapped again, a die held), Score writes; "Pick a box to score" with no rolls left on full screen. The bot's first roll held a second beat (`battleSession`, `BattleScreen`). The menu's tiers a line each | the wiring |
| 4 Acceptance (Playwright) | `layout.spec.ts` at 1400×315 and 1400×560: the button under the dice, the tray inside its column, the card as low as the tray; Roll → Score → Roll | the real layout |

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **D-049; the sketches** — `DeskGame` with one button, the menus' tiers a line each; `UI.md`; the canvas republished | the user's word (they set the behaviour) |
| 2 | **The choice** — `selection.ts` | layer 1 red first |
| 3 | **The button, the beat, the tiers** — `DiceTray`, `MatchScreen`, `BotTurnPlayer`, `MainMenu` | layer 2 |
| 4 | **The low window** — `MatchScreen`'s grid | layer 4, shown to fail without it |
| 5 | **Close** — `npm run verify`; on https://home.gekht.us/e/yacht/; `SUMMARY.md`, README, `BUILD-PLAN.md` §4 | the gate |

## Gate

`npm run verify`.
