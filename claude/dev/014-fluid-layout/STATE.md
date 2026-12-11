# 014-fluid-layout — state

Live during phase 6 only. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and
decisions to [`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** — (closed; `SUMMARY.md`)

## Done so far

- [x] step 1 — `layout.spec.ts` failed against the old build: a die 4 px wide, and no phone layout
  just below the line
- [x] step 2 — the breakpoint (now 960 px) in every media query; the proportional columns; `.main`
  a size container; below the line the phone's column centred, at most 560 px
- [x] step 3 — the trays and the die scale; `layout.spec.ts` green in Chromium and WebKit at
  960×655 and 959×655
- [x] step 4 — by eye in Chromium (Playwright screenshots) at 960×655 and the user's 978×655: the
  solo game empty and with held dice, Mrs. Pemberton's turn with and without `?debug`, a Color
  Battle's end; at 959 the phone column; `?debug` side by side just above the 480 px threshold
  (1190 wide) with a four-dice keep. At 1440 the columns measure 290 / 592 / 470, a die 92 and a
  gap 22
- [x] step 5 — close: `npm run verify` green (unit 569, integration 207, e2e 42 + 14 skipped by
  design); the user looked at it by hand and approved

## Deviations from the plan

- **The breakpoint moved from 1000 to 960, and the phone's column is now centred.** The user's
  window was 978×655, not 1000×700 (their screenshot's scale is about 1.6). At 1000 it would have
  got the phone layout, stretched to full width. The user chose 960 and a centred column of 560 px.
  D-039, `UI.md`, `DESIGN.md`, `PLAN.md` and the spec were updated to match.
- **Both risks came true.** The `?debug` options overlapped their chips, so below 480 px of the
  middle column they go under the move. The Battle end's "24 : 303" broke onto two lines and pushed
  the breakdown into Play again, so its figures and padding scale with the column. Its breakdown's
  value columns go from 88 down to 64 px, so the labels stay on one line. These are checked by
  eye only; the spec does not assert them.
- The fractions `15.54cqi` and `3.7cqi` gave 91.98 and 21.89 at 1440. They are now exact
  (`100cqi * 92 / 592`), and 1440 is unchanged to the pixel.
