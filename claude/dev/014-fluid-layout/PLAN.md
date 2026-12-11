# 014-fluid-layout — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit | — | there is no logic: the change is CSS |
| 2 Component | — | jsdom does no layout |
| 3 Fault injection | — | nothing to inject |
| 4 Acceptance (Playwright) | `e2e/tests/layout.spec.ts` in Chromium and WebKit, a Battle against Margo, Classic. At 960×655: the empty slots, then the rolled dice, are square, at least 48 px, inside the tray and apart from one another; the card is beside the dice; no sideways scroll. At 959×655 the phone's "Score…" link is shown and the card is not, in a centred column no wider than 560 px. The existing specs at 390×844 and 1440×900 unchanged | real layout in both engines |

**Expected values.** From D-039's arithmetic: the middle column is 312 px at 960 px wide, so a die
is 92/592 of it, 48.5 px. The test asks for at least 48 px. The column's 560 px is D-039's. The
other checks are invariants: square, inside, apart, centred, no overflow.

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The failing check.** `layout.spec.ts` against today's build | it fails on the dice's size |
| 2 | **The breakpoint and the columns.** 900 → 960 in every media query; the proportional columns; the middle column a container | grep finds no `900px` media query left |
| 3 | **The middle column scales.** The die, the gaps and the padding in `DiceTray` and `BotTurn`; the ring and the frame in `Die` | `layout.spec.ts` green |
| 4 | **Every occupant at the smallest full screen and the user's 978×655, by eye.** In Chrome: the solo game, a Battle against Mrs. Pemberton (the longest name), the bot's turn with and without `?debug`, the Battle end, the hints and the confirm under the tray. Fix what does not fit | screenshots look right; the user looks too (memory: UI by hand before commit) |
| 5 | **Close.** | `npm run verify` |

## Gate

`npm run verify` — with `layout.spec.ts` in Chromium and WebKit.

## Risks

- **The bot's reason with `?debug`** puts two columns in the middle at 312 px. If they do not fit,
  stack them below a width, with a container query.
- **The Battle end's `64px` "182 : 175"** may not fit in 312 px. Scale it the same way.
