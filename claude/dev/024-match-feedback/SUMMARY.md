# 024-match-feedback — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`: unit 709, integration 289, e2e 110 + 34
skipped by design)  ·  **Commits:** one named `024-match-feedback`
**Capability advanced:** `APP-MATCH` — the user's findings from playing 023 (D-049). On
https://home.gekht.us/e/yacht/; the user played it (2026-12-13): "much better".

## What shipped

- **One button on full screen** (`DiceTray`): Roll; "Score N in X" with the new total while a box is
  chosen; "Pick a box to score", disabled, with no rolls left. The confirm under the tray is a phone's
  only (`phone-only`). `selection.ts`: the chosen box tapped again is unchosen; a die held or released
  unchooses it.
- **A bot's first roll held two beats** (`BotTurnPlayer`) before it marks what it keeps.
- **A low full-screen window**: the first row `minmax(min-content, 1fr)`, the card pane `contain:
  size` — the page scrolls, the card reaches the bottom beside the tray.
- **The menu's tiers a line each** (`tier.of`): "Classic: basic", then "Color: strong".
- Sketches: `DeskGame` (one button), the `DeskMenu*` tiers; `UI.md`; D-049.

## Deviations from the design

- None.

## What this step proved

- At 1400×315 the tray stays inside its column and the card is as low as it; without the grid change
  the test fails.

## Deferred

- `pwa.spec.ts`'s flaky offline test (021's) — the user's to decide.

## For the next step

- Component tests see both layouts at once: a control shown on one layout only is found twice; the
  screen tests take the first confirm.
