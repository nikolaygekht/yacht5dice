# 010-match-screen — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | `launch`: every accepted and refused parameter. `matchView`: turn N of M, rolls used, dice with color and symbol, each box written / "+N" / zero / not allowed (Joker), the three best options, totals and the upper progress, the end. `selection`: every key of D-026 in every state — what it selects, what command it asks for, and that a key not allowed now does nothing | the screen's whole meaning without a DOM: what is shown and what a key asks for |
| 2 Component (jsdom) | `MatchSession` plays a scripted Classic match and a scripted Color match to the end. The rendered screen over a scripted mode: a tap holds a die; a known roll shows its options in the card; choosing a box and confirming writes it and the total moves; on a phone-width layout the panes switch; the end shows the final total; "Play again" starts a fresh match. The keyboard plays a turn from roll to write | the components wired to the session: that a tap or a key reaches the right command and the screen follows |
| 3 Fault injection (jsdom) | Keys and taps in states that do not allow them: hold or ↑ before the first roll, roll after the third, Enter with no roll, a tap on a written box, on a box the Joker refuses, keys after the match's end. A malformed query (`seed=abc`, `seed=-1`, `seed=2^32`, `rules=foo`) | what a normal game never produces: the screen must refuse quietly, never throw a `RuleViolation` into the page |
| 4 Acceptance (Playwright) | A solo match to its end in Classic and in Color, in Chromium and WebKit, at 390×844 and 1440×900, by pointer; one match by keyboard alone at 1440×900; the page loads with no failed request and no error (the existing check, now with fonts) | the real build in real engines: layout at both sizes, focus and key handling (WebKit), fonts served from our files |

**Expected values.** Scores shown for a scripted roll are worked out by hand from `GAME-DESIGN.md`
§3–6 and cited (a Full House 25, a Large Straight 40, the upper bonus at 63, Color's boxes from
§5–6). Invariants: the total shown equals the sum of the boxes shown plus the bonuses; a match of N
boxes takes exactly N turns; the options never include a written box. The e2e suite asserts
invariants only — 13 / 17 turns played, the end reached, the end's total equal to the card's — not
a total pasted from a run.

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The end screen designed.** `MatchEnd` for phone and full screen added to `claude/sketches/` (and the canvas's `canvas.json`), described in `UI.md` §2, the canvas republished | the user's review on the canvas |
| 2 | **What the screen means.** `launch`, `seed`, `matchView`, `selection`, the new strings | layer 1 green; coverage of the four modules |
| 3 | **The session.** `MatchSession` plays a scripted match in each rule set | layer 2 session tests green |
| 4 | **The screen by pointer.** Fonts, `MatchScreen` and its parts, `App` as composition root; both layouts by CSS (P-1); the existing `App` and start tests updated to the match screen | layer 2–3 component tests green; `npm run dev` shows the screen at both sizes |
| 5 | **The keyboard.** D-026 wired through `selection` in `App`; Space never also "clicks" the focused button | layer 2–3 keyboard tests green — done with step 4: the wiring is a dozen lines of `App` |
| 6 | **Acceptance.** `e2e/tests/match.spec.ts` — the matches of layer 4; break-the-code checks (below) | `npm run verify` |

**Break-the-code checks** before closing, each in a copy-aside file: `matchView` shows the score of
the next box instead of this one's — layer 1 view tests go red; `selection` lets Enter write a box
the Joker refuses — layer 1 and 3 go red; the card writes on choose without confirm — layer 2 goes
red; the phone hides the card pane for good — e2e at 390×844 goes red.

## Gate

`npm run verify` — with the new e2e specs, in Chromium and WebKit at both sizes.

## Risks

- **Space on a focused button.** The browser clicks a focused button on Space; a global Space that
  also rolls would roll twice. Exposed by the keyboard tests in sub-step 5 and the e2e keyboard match
  in WebKit.
- **The phone's card pane at 390×844.** Seventeen boxes plus totals in Color may not fit; the pane
  scrolls, and the confirm must stay reachable. Exposed by the e2e match in Color at phone size.
- **The sketches' end screen changes the step.** If the review asks for more (a history of turns,
  a comparison with records), that is `SAVE`'s or a later step's, noted, not grown into 010.
