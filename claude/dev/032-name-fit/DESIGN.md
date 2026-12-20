# 032-name-fit — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code. Found
by the user, 2026-12-20, in the README's screenshots (D-062).

## Goal

Every opponent's name is shown whole beside a three-digit total: in its panel on a phone, and in
the scorecard's head on a phone and on full screen. Verified in Chromium and WebKit at both
reference sizes (D-002, D-008), for all seven opponents, with the widest three-digit total.

**Capability:** `APP-MATCH` (`BUILD-PLAN.md` §4)  ·  **Governing sections:** `UI.md` §2 (4, 4b, 4d),
§3 (3, 3b, 3d); D-028, D-042, D-062

## What was wrong

Measured at 390×844 with the opponent's total in the hundreds:

- **The opponent's panel on a phone.** A panel is about 170 px wide; the portrait (28 px), the total
  (26 px type, ~60 px for three digits) and the gaps leave ~35 px for the name. The panel has no rule
  for a name that does not fit, so the text runs out of its box and under the total: Timmy, Lenny,
  Frank, Margo and the Magister all do. The sketches were drawn with "Lenny" and a two-digit-wide
  total, so nobody saw it. Shrinking the type to the sketch's sizes is not enough: "Magister" still
  misses by a few pixels at 390 and most names do at 360.
- **The scorecard's head.** The bot's column is 72 px on full screen, 64 on a phone; a 20 px
  portrait, a gap and the short name need up to ~81. The column is a flex box, so its ellipsis never
  applies and the name is cut mid-letter: "Magiste" everywhere, Timmy and Mrs. P. on a phone too.

Full screen's panels are wide enough for every name (measured 960 to 1440).

## The behaviour

- **A panel on a phone has two lines** (below 960 px, D-039): the portrait and the name on the
  first, the whole width of the panel; the status ("your turn", "up next", "playing") and the total
  on the second. The person's panel the same, without a portrait, its first line as high as the
  portrait, so the two side by side still match — the totals in line. A name too long even for a whole line (face to face, D-042) is cut with an ellipsis and
  whole in its title, as now; below the reference width the status wraps rather than being cut.
  Full screen's panels unchanged.
- **The scorecard's head names the bot without its portrait**, like the people's columns: the short
  name, centred, cut with an ellipsis only if it could ever not fit. The portrait stays on the
  bot's panel beside the card (full screen) or above the tray (a phone), and at the end.

## Not in this step

Changing the column widths of the card (every row's grid would move); a smaller total on a phone.

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `app/src/match/OpponentPanel.svelte` | Boundary | A bot's panel; on a phone in two lines | the portrait and the name a line of their own |
| `app/src/match/PlayerPanel.svelte` | Boundary | A person's panel; on a phone in two lines, as the bot's | |
| `app/src/match/ScoreCard.svelte` | Boundary | The card's head names a bot by its short name, as a person | the portrait import dropped if unused |

## Public surface

None changed; the components' props are the same.

## Seams

None new. The end-to-end test reads the layout: the name's text (a `Range` over it, the ink, not the
box) against the total's box, and the head's column `scrollWidth` against its width.

## Decisions

- **Two lines on a phone** rather than smaller type: it fits every name at 390 with room, and still
  at 320, where smaller type does not. Rejected: *the sketch's smaller sizes* — measured, still
  short; *dropping the portrait on a phone* — the character is the value (`CLAUDE.md`), and still
  short at 360; *an ellipsis alone* — "Ma…" is not a name.
- **No portrait in the card's head** rather than wider columns: the head labels a column of
  numbers, as "You" does; the face is beside it already. Rejected: *wider columns* — every row's
  grid changes and the box names lose room at 960; *the portrait above the name* — the full
  screen's head is 36 px high and cut it; *letting the head overflow its column* — fits by a few
  pixels in Chromium, not a rule.

## Open questions

None.
