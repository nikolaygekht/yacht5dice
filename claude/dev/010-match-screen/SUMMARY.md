# 010-match-screen — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`)  ·  **Commits:** the one commit named `010-match-screen`
**Capability advanced:** `APP-MATCH` — status in `BUILD-PLAN.md` §4 updated to: in progress — the
match screen for one person, both rule sets, both layouts, the keyboard (010).

## What shipped

- **The match screen for one person alone** (Free game, one seat): roll, hold, release, see what
  each box would score (P-3), choose and confirm, the next turn, the end with the whole card and
  "Play again" (D-025). Classic and Color; phone 390×844 (dice and card as two panes, P-1) and full
  screen 1440×900 (player, tray, card side by side); Color dice with their symbols (P-2); the
  keyboard on full screen (D-026). Fonts Inter and Unbounded from `@fontsource/*`, no request
  leaves the site.
- **`app/src`**: `launch.ts` (`?rules=classic|color&seed=N`, parsed once; falls back to Classic and
  a fresh seed), `seed.ts` (`crypto`), `main.ts` (composition root), `App.svelte` (view and
  selection state, the window's keys), `match/matchView.ts` (the screen's meaning as plain values —
  open boxes with their score and the total they leave, the three best, totals, the end),
  `match/selection.ts` (`next`: selection × view × input → selection + command; `chosenBox`),
  `match/MatchSession.ts` (controller over the engine's `Match` and `TurnController`), and the
  components `MatchScreen`, `PlayerPanel`, `DiceTray`, `Die`, `ScoreHints`, `ScoreCard`,
  `ConfirmScore`, `MatchEnd`; `app.css` (the tokens of `UI.md` §4, the 900 px breakpoint); the
  string table with box names, hints (points from the rules config) and `{param}` substitution.
- **Tests**: app unit (launch, seed, view, selection, strings); integration in jsdom (the session
  plays scripted matches to 418 and 135 by hand; the screen by pointer and keyboard, the Joker, the
  end, keys that are not allowed); `e2e/tests/match.spec.ts` — a Classic and a Color match to the
  end in Chromium and WebKit at both sizes, the card adding up to its grand total, and a Color
  match by keyboard alone on full screen. Test seam: `app/test/support/scripted.ts`, a one-seat
  mode with dice written in the test — no engine change.
- **Sketches**: `End.dc.html`, `DeskEnd.dc.html` (solo / battle), `DeskGame`'s keys per D-026;
  `UI.md` §2.1 #6, §2.2 #4. **Decisions** D-022 (the screens in four steps), D-023 (P-1–P-3),
  D-024 (the keyboard, as first decided), D-025 (the end shows the whole card), D-026 (the keyboard
  as played by hand: Space holds, Enter rolls and writes, ↓ / ↑ to the card and back — replaces
  D-024).

## Deviations from the design

- `main.ts` is the composition root; `App` takes the session as a prop (the component tests' seam).
- The confirm is its own component, under the tray on full screen: inside the card, Color's card
  did not fit 900 px.
- The keyboard's steps 4 and 5 were one: the wiring is a dozen lines.
- The bonuses are rows of the card throughout, not only at the end.
- The keyboard changed after the user played the built screen by hand: D-024 → D-026; and the card
  now scrolls to keep the keyboard's chosen box in sight, checked in a 1440×640 window.

## What this step proved

- The engine's controllers drive a real screen unchanged; everything the screen shows comes from the
  engine through `matchView`, and a scripted mode is enough to test it at layer 2.
- A whole match plays to its end, in both rule sets, by pointer in Chromium and WebKit at both
  reference sizes, and by keyboard alone on full screen; the card always adds up to its total.
- Keys and taps that are not allowed do nothing and throw nothing; Space never also clicks a focused
  button.
- Break-the-code checks redden the intended tests (the step's `STATE.md`); one gap found and closed —
  a card total without the Yacht bonuses was invisible to the seeded e2e matches.

## Deferred

- The bot, the opponent's panel and line, Battle — step 011 (D-022); the menus, Free game with
  several seats, Duplicate, P-4 — 012; the PWA — 013; saving — `SAVE`.
- Esc = Menu on the end screen — with the menus (012).
- Roll animation, sound, the Russian localization — `POLISH`.

## For the next step

- **011** puts a bot into this screen: `MatchSession` is one seat and `matchView` reads seat 0 —
  both are to be redesigned for two seats, not patched. The end sketches already have a Battle
  variant.
- The seed from the URL is accepted in every build — fine for a solo match, a question for
  Duplicate's fairness (012).
