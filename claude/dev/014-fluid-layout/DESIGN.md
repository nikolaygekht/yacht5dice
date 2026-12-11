# 014-fluid-layout — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The full-screen match fits every window from 960 px wide up to 1440 px, the reference size. At
1440 nothing changes. Below 960 px the phone layout takes over, in a centred column up to 560 px
wide (D-039). The user found the gap: in a window of about 978×655 the dice were squashed into
dashed strips and the texts in the middle column broke word by word.
**Verified by** e2e in Chromium and WebKit at 960×655, the smallest full screen at the user's
window height, with a Battle against Margo. The five dice and the empty slots are square, at least
48 px, inside the tray and apart from one another, and the page does not scroll sideways. At 959×655
the phone layout shows, in a centred column no wider than 560 px. The existing specs at 390×844 and
1440×900 stay green.

**Capability:** `APP-MATCH` (`BUILD-PLAN.md` §4)  ·  **Governing sections:** `UI.md` §2.2 / D-002,
D-023, D-039

## Not in this step

- **Low windows.** Below 900 px high the card scrolls inside its column, as it does now; nothing
  else changes for height.
- **The menus** — step 015, **the PWA** — 016 (renumbered by this step).
- **The sketches.** They are drawn at the reference sizes, which do not change, so the canvas is not
  republished.

## Modules

This step adds no modules. It changes only the styles of existing ones.

| Module | Role | Change |
|---|---|---|
| `app/src/app.css` | Boundary (view) | the breakpoint 900 → 960 px (`.phone-only`, `.desk-only`) |
| `app/src/match/MatchScreen.svelte` | Boundary (view) | the breakpoint; the three columns proportional with floors; the middle column a size container; the phone's column centred, at most 560 px |
| `app/src/match/DiceTray.svelte`, `BotTurn.svelte` | Boundary (view) | the breakpoint; the die, the gaps and the tray's padding taken from the middle column's width |
| `app/src/match/Die.svelte` | Boundary (view) | the breakpoint; the held ring and the selection frame scaled with the die |
| `app/src/match/MatchEnd.svelte` | Boundary (view) | the breakpoint; the figures, the padding and the breakdown's columns scaled with the middle column |
| `OpponentPanel`, `ScoreCard`, `ConfirmScore` `.svelte` | Boundary (view) | the breakpoint only |

## Public surface

None. No script changes, and the strings stay as they are.

## Seams

None new. The e2e viewport is the only thing a test controls.

## Decisions

The numbers are derived here and recorded as D-039.

- **Columns** `minmax(210px, 290fr) minmax(0, 592fr) minmax(350px, 470fr)`. Within the 1352 px
  that 1440 leaves (24 px padding a side, two 20 px gaps), these fractions give exactly 290, 592 and
  470, today's fixed columns. At 960 px, 872 px remain: the side and the card hit their floors
  (210, 350) and the middle gets 312.
- **The middle column scales as one picture.** At 1440, 592 px = five 92 px dice + four 22 px
  gaps + 2 × 22 px padding. The die is `min(92px, 100cqi * 92 / 592)` and the gaps and padding
  `min(22px, 100cqi * 22 / 592)`, against the middle column (a container). Exact fractions, so
  that at 592 they give exactly 92 and 22 and always add up to the column. At 312 they give 48.5
  and 11.6, and in the user's 978 window 51 and 12.
- **The held ring and the selection frame scale with the die** on full screen (4 + 4 px and
  10 + 3 px at 92). A 12 px gap would otherwise be swallowed by a fixed 13 px frame. The phone keeps
  its fixed values.
- **The breakpoint 960 px**, the user's choice over 1000. It keeps their 978 window on full screen.
  Below it the middle column would fall under 312 px and the dice under about 48 px. An iPad in
  landscape (1024 px and wider) keeps the full screen, as D-002 asks.
- **The phone's column at most 560 px, centred**, so a mid-size window does not stretch the tray.

Rejected: `minmax(220px, 290px) … minmax(360px, 470px)` with a `1fr` middle. Grid grows the bounded
tracks to their maximum before an `fr` track gets anything, so at 1000 px the middle would get
about 150 px, which is the bug itself. A breakpoint of 1000 px (dice of at least 55 px) was built
first, then dropped: the user's own window is 978 px wide.

## Open questions

None.
