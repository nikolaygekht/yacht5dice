# 026-settings — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | `settings`: the defaults, a pace's beat, `parseSettings` round-trips and refuses each malformed part. `navigation`: Settings from the menu, each question asked and answered, Back. `timerPace` reads its beat each wait | the rules |
| 2 Component (jsdom) | The screen: a pace chosen and saved, the switches, each clearing asks — Cancel keeps, Clear clears (the high scores, the record, the saved match: Continue disabled after). The match: "+N" off, an empty box without a number, a chosen one with it; "You can score" off; the key line off | the wiring |
| 3 Fault injection | Storage failing: the settings act in memory | |
| 4 Acceptance (Playwright) | `settings.spec.ts`: Fast — a bot's turn quicker, after a reload too; "+N" off on the card; the record cleared, the Opponents screen empty | real storage, real time |

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The sketches.** Phone 1h, 1i, Full screen 1g; Settings enabled in the menus; `UI.md`; republished | the user's review |
| 2 | **The settings.** `settings.ts` | layer 1 red first |
| 3 | **The store, the book, the pace.** | layers 1–3 |
| 4 | **The screen and the match.** `Settings.svelte`, navigation, the hints, the key line, the clearings, About | layer 2 |
| 5 | **Acceptance.** `settings.spec.ts` | layer 4 |
| 6 | **Close.** `npm run verify`; on the website; `SUMMARY.md`, README, `BUILD-PLAN.md` §4 | the gate |

## Gate

`npm run verify` with `settings.spec.ts` in Chromium and WebKit.
