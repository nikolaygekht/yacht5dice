# 010-match-screen — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

A person plays a whole match alone on the match screen — rolls, holds, sees what the roll would
score, writes a box, sees the match's end — in Classic and in Color, on a phone and on full screen,
with the mouse or touch and, on full screen, with the keyboard alone (D-026). **Verified by** the
end-to-end suite playing a solo match to its end in both rule sets, in Chromium and WebKit at
390×844 and 1440×900, and one match by keyboard alone at 1440×900.

**Capability:** `APP-MATCH` (`BUILD-PLAN.md` §4), the first of three steps (D-022)  ·  **Governing
sections:** `GAME-DESIGN.md` §2 (the turn), §3–6 (boxes and scoring), §7.1 (Free game, one seat) /
`UI.md` §2.1 #4–5, §2.2 #3, §4 / D-002, D-023 (P-1, P-2, P-3), D-026

## Not in this step

- **Opponents** — no bot, no worker, no opponent's panel or line: step 011. The match is a Free
  game with one seat, `['human']` (§7.1).
- **Menus** — main menu, new game, choosing an opponent, Battle and Duplicate: step 012. Until then
  the app opens straight into a match; its rules come from a URL parameter.
- **PWA** — manifest, service worker, offline, install: step 013.
- **Saving** — a reload starts a new match (`SAVE`).
- **Polish** — roll animation, sound, the Russian localization (`POLISH`); phone in landscape and
  the widths between the two reference sizes beyond "nothing breaks" (`UI.md` §5).

## Modules

Folders by purpose (D-010). The engine is used as it stands; this step adds nothing to it.

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `app/src/match/MatchSession.ts` | Controller | Plays one person's match: rolls (opening the turn if none is open), holds and releases a die, writes a box, plays again — and gives back the screen's view | wraps the engine's `Match` + `TurnController`; takes the rules, the seed, the seed source and (for tests) the mode; no browser handle |
| `app/src/match/matchView.ts` | Entity (rule) | Projects a match and its open turn onto what the screen shows: turn N of M, rolls used, the dice, each box's written score or what the roll would score in it (P-3), totals, the upper section's progress, the end | pure, values in, a plain frozen object out; the scores come from the engine's `ScoringController`, never computed here |
| `app/src/match/selection.ts` | Entity (rule) | The keyboard's and the pointer's selection: which die is selected, whether the dice or the card has focus, which box is chosen — and the command a key or a tap asks for | pure: (selection, view, input) → (selection, command or none); a key that is not allowed now does nothing (D-026). `chosenBox` — the chosen box if it can still be written, for the card and the confirm |
| `app/src/launch.ts` | Entity (rule) | Parses the page's query once: `rules=classic\|color`, `seed=<0…2³²−1>`; anything else falls back to Classic and a fresh seed | parse once, at the edge (`DEV_APPROACH.md` §3.4) |
| `app/src/seed.ts` | Boundary | A fresh seed from `crypto.getRandomValues` | the only place `crypto` appears |
| `app/src/main.ts` | Boundary | The composition root: fonts and styles, the launch read from the address, the session with the real seed source, the screen mounted | the only place a boundary is constructed |
| `app/src/App.svelte` | Boundary | Holds the view and the selection as state; routes every key and tap through the selection to the session | takes the session as a prop — the test seam; the keys from the whole window, their default prevented |
| `app/src/match/MatchScreen.svelte` | Boundary | The match's layout: on a phone the dice pane or the card pane (P-1), on full screen both side by side; the breakpoint at 900 px is CSS | renders the view, forwards events; `data-pane` says which pane a phone shows |
| `app/src/match/DiceTray.svelte`, `Die.svelte` | Boundary | The tray and a die: pips, in Color its color and its symbol ● ▲ ■ (P-2); held = raised with a ring and "hold"; the selected die marked | |
| `app/src/match/ScoreCard.svelte` | Boundary | The card by section: written scores bold, "+N" in an empty box, grey for a zero, the chosen box filled; the bonuses and totals as rows of their own (D-025) | a group named "Scorecard" |
| `app/src/match/ConfirmScore.svelte` | Boundary | The confirm of P-3: "Score N in X", the grand total it leaves | under the tray on full screen (as `DeskGame`), under the card on a phone, kept in reach |
| `app/src/match/ScoreHints.svelte` | Boundary | The phone's "You can score": the three best options | the three are picked in `matchView`, not here |
| `app/src/match/PlayerPanel.svelte` | Boundary | The person's total and the upper section's progress (x / threshold) | the threshold from the rules config (§6.2) |
| `app/src/match/MatchEnd.svelte` | Boundary | The match's end: the final total and its parts, "Play again" (same rules, a fresh seed) | `End.dc.html` / `DeskEnd.dc.html`, `UI.md` §2.1 #6, §2.2 #4, D-025: on a phone it replaces the dice pane and shows the whole final card, scrolling, the button at its end; on full screen it replaces the tray, the card beside it. Enter plays again. In 010 the solo variant, without Menu (012) |
| `app/src/strings/en.ts` | Entity (data) | Every new interface text: box names (D-001), labels, hints, the end | the box names are `GAME-DESIGN.md` §3–5's canonical ones |
| fonts | — | Unbounded and Inter from `@fontsource/*`, bundled by Vite | no request leaves our site |

## Public surface

- **App:** nothing exported — the app is the composition root (`main.ts`).
- **Engine:** unchanged. If the view needs something the engine does not expose, that is a finding
  for this file, not an import from a private path.
- **The URL** is a surface: `?rules=color&seed=12345`. It exists so that 010 can choose its rules
  without a menu and so that the e2e suite plays a known match; 012's menu takes over the rules.

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| the dice | the engine's `ModeRules` (its `dice()` gives the `DiceSupply`) | a scripted mode: one seat, dice from a list of rolls written in the test | layer 2: a known roll shows known options — numbers by hand from `GAME-DESIGN.md` §6 |
| the seed | `SeedSource = () => number` | a constant | layer 2: play again without `crypto` |
| the session | `App`'s `session` prop | a real `MatchSession` over a scripted mode | layer 2–3: the whole screen in jsdom |
| the query | a `string` into `launch()` | the string itself | layer 1: every accepted and refused parameter |
| keys and taps | DOM events | `@testing-library` events in jsdom | layer 2: the keyboard plays a turn; layer 3: keys in states that do not allow them |

The session is not faked anywhere: it is a controller over real entities, cheap to build with a
scripted mode.

## Decisions

- **The view is a snapshot, not the engine's objects.** The engine's things are classes with private
  fields; Svelte's state does not see into them. `App` derives the view from the session and a
  counter it bumps after every command. The rejected alternative — wrapping engine objects in
  reactive proxies — reaches into the engine for the UI's sake.
- **The keys are the window's, their default prevented.** Space or Enter on a focused button would
  click it as well as act on the selection. Every key of D-026 goes through the selection, wherever
  the focus is; a key with Ctrl, Alt or Meta is left alone, and Tab stays the browser's.
- **The keyboard works at every width.** D-026 describes it for full screen; on a phone the same
  keys do the same things (Enter shows the card pane). Disabling it by width would need a
  `matchMedia` boundary for nothing.
- **The selection is its own entity.** Both the keyboard and the pointer change it, so "choose a box,
  then confirm" (P-3) is one rule in one place; the components only render it.
- **The seed from the URL is accepted in every build.** The e2e suite tests the built site; a solo
  match gains nothing from a chosen seed. Duplicate's fairness against a chosen seed is 012's
  question.
- **Fonts as packages, not a link to Google Fonts** — the e2e suite allows no failed request, and
  offline (013) would need them local anyway. Two new dependencies of `app`: `@fontsource/inter`,
  `@fontsource/unbounded`; `CLAUDE.md`'s stack gets them.

## Open questions

None. The end screen was settled on the canvas with the user (D-025).
