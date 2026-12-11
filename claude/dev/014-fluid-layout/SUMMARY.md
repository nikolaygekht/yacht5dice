# 014-fluid-layout — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`; `layout.spec.ts` in Chromium and
WebKit)  ·  **Commits:** the one commit named `014-fluid-layout`
**Capability advanced:** `APP-MATCH` — still in progress. The full screen now scales from 960 px
(D-039).

## What shipped

- **The rule** (D-039, `UI.md` §2.2). The full screen is used from 960 px wide and scales down from
  1440. Below 960 the phone layout is used, in a centred column at most 560 px wide. The breakpoint
  had been about 900 (D-023).
- **The columns** (`MatchScreen.svelte`) are `minmax(210px, 290fr) minmax(0, 592fr)
  minmax(350px, 470fr)`: exactly 290, 592 and 470 at 1440, and 210, 312 and 350 at 960. The middle
  column is a size container.
- **The middle column scales as one picture.** In `DiceTray` and `BotTurn` a die is 92/592 of the
  column and the gaps and the tray's padding are 22/592, capped at 92 and 22 px. In `MatchEnd` the
  figures, the padding and the breakdown's value columns scale the same way (88 → 64 px). In `Die`
  the held ring and the selection frame scale with the die, on full screen only. In `BotTurn`, with
  `?debug`, the options weighed go under the move when the column is narrower than 480 px.
- **The breakpoint** is 960 in every media query (11, in 10 files).
- **Tests:** `e2e/tests/layout.spec.ts`. At 960×655 the empty slots and the rolled dice are square,
  at least 48 px, inside the tray and apart from one another, the card is beside them, and nothing
  scrolls sideways. At 959×655 the phone layout shows, in a centred column no wider than 560 px.

## Deviations from the design

- **The breakpoint was first 1000, then 960.** The user's window was 978×655, not the 1000×700 read
  off the screenshot, whose scale is about 1.6. At 1000 that window would have got the phone layout,
  stretched to its full width. The user chose 960 and a centred phone column of 560 px.
- **Both planned risks came true.** The `?debug` options overlapped their chips at the minimum, and
  the Battle end's "24 : 303" broke onto two lines into Play again. Fixed as above.
- **Rounded fractions** (`15.54cqi`, `3.7cqi`) gave a 91.98 px die at 1440. They became exact
  fractions, so 1440 is unchanged to the pixel.

## What this step proved

- At 960×655, in Chromium and WebKit, the dice keep their shape and fit, the card stays beside
  them, and there is no sideways scroll. At 959 the phone layout is shown, centred.
- At 1440 the screen measures as before: columns 290 / 592 / 470, a die 92 px, a gap 22 px.
- Checked by eye only (Playwright screenshots in Chromium at 960×655 and 978×655, and at 1190 wide
  for `?debug`): the bot's turn with and without `?debug`, the Battle end, the longest name
  (Mrs. Pemberton). The user looked at it by hand.

## Deferred

- **Low windows.** Below 900 px high the card scrolls inside its column. Nothing else adapts to
  height.
- The sketches are drawn at the reference sizes, so the canvas was not republished.

## For the next step

- New full-screen parts in the middle column should size from the column (`cqi`, as the tray does),
  not in fixed px. The smallest middle column is 312 px.
- The menus are step 015, and the PWA 016.
