# 015-menus — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | `setup`: the defaults; `lineUpOf` for a solo Free game and for a Battle against each opponent; Duplicate not available. `opponents`: the seven in roster order; each tier per rules as `GAME-DESIGN.md` §9's table (Iris basic / strong, Frank strong / basic, the Magister top / top). `navigation`: every move from every screen, including those that change nothing (`stay` with no question open, `next` on full screen); Esc's meaning by where one is. `launch`: a bare address goes to the menu; `rules`, `seed` or `opponent` go to the match; `debug` alone goes to the menu with debug | the screens' logic without a DOM |
| 2 Component (jsdom) | `App` with a factory over `LocalDecider` and a manual pace. Menu → New game → Battle, Color, Iris → Start shows a Color Battle against Iris. Free game → Start shows a solo match. Menu in the match opens the question: Stay keeps the match as it was, Leave shows the menu. At the end Menu goes straight back. The disabled items do nothing | the screens wired to the session |
| 3 Fault injection (jsdom) | Leaving during a bot's turn, its decision still pending: after the decision arrives, the left session asks no more and tells no one. A new match started right away plays its own bot. Esc during a bot's turn opens the question (012's "every key but Enter does nothing" test changed on purpose). D-026's keys on the menu screens: nothing happens and nothing throws | what a normal game does not produce |
| 4 Acceptance (Playwright) | `menu.spec.ts` in Chromium and WebKit at 390×844 and 1440×900: from `./`, solo Color to the end and Menu; Battle against Margo, Classic, to the end; leaving by Menu (Stay, then Leave) and by Esc on full screen. At 960×655 and 959×655: the new game's Start is in view after scrolling, nothing scrolls sideways. `start.spec.ts` changed: a bare address shows the menu. The other specs unchanged (they open matches by address) | the real build, both engines, the native dialog's Esc and focus |

**Expected values.** The tiers are `GAME-DESIGN.md` §9's table, written into the test by hand, not
read from the roster under test. The rest are invariants: the screen shown and the line-up made.

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The sketches.** Main menu, new game and opponent (both layouts): tiers, descriptions without lines, the disabled items, Duplicate and adding players disabled, "Free game". The match: Menu in the header, the leave question (new boards), Menu at the end. The old boards' speech bubbles removed (D-035). The canvas republished | the user's review on the canvas |
| 2 | **What the menus mean.** `setup`, `opponents`, `navigation`, `launch`; the strings | layer 1 green |
| 3 | **A session per match.** `MatchSession.close()`; `main.ts`'s factory | layer 3 for the session green |
| 4 | **The screens.** `MainMenu`, `NewGame`, `OpponentChoice`, `LeaveMatch`, Menu in the match; `App` on `navigation` | layers 2–3 green; by eye at 390, 960×655, 978×655 and 1440 |
| 5 | **Acceptance.** `menu.spec.ts`, `start.spec.ts` changed | `npm run verify`; the user plays it by hand |

## Gate

`npm run verify` — with `menu.spec.ts` in Chromium and WebKit.

## Risks

- **The window keys.** `App` prevents the default of Space, Enter, the arrows and Esc on the whole
  window. Left on, they would stop the menus' buttons and the dialog's Esc. The cheapest exposure:
  layer 2 checks that the handler is off outside the match screen, and e2e presses Enter and Esc on
  a real dialog in WebKit too.
- **The new game at 655 px high on full screen**, with mode, rules, the opponent's card, the seven
  and Start, is the likeliest place for D-039's bug to come back. It is measured at 960×655 in step
  4, before the e2e.
- **A bot turn of a left match** still running against the shared worker would slow the next
  match's bot and could show on the wrong screen. Layer 3 covers it.
