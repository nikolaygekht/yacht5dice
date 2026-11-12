# Project state

**Updated:** 2026-11-12 · **Steps `001-skeleton`, `002-rules` and `003-match` are committed, not
pushed. The working tree is clean.**

## 1. What is ready

- **The game design** — [`claude/GAME-DESIGN.md`](claude/GAME-DESIGN.md): rules and scoring for
  Classic (13 boxes) and Color (17), the three modes (Free game, Battle, Duplicate), the opponents'
  model, the seven-opponent roster with starting parameters and quirks, calibration and acceptance
  criteria, history of the Yacht family.
- **The interface sketches v1** — [`claude/UI.md`](claude/UI.md), sources in
  [`claude/sketches/`](claude/sketches/), canvas at https://claude.ai/artifact/XpUC9grhHsiokXib9qWkbg:
  phone and full-screen paths from the main menu to scoring, seven portraits.
- **Decisions D-001 to D-010** — [`claude/DECISIONS.md`](claude/DECISIONS.md): English first, two
  layouts, per-language character names, the name *Yacht Dice Game*, the box *Yacht*, documentation
  in English, this working process, end-to-end tests in Chromium and WebKit, tests in `test/`
  beside `src/`, and source folders by purpose rather than ECB role. Proposals
  P-1…P-6 from the sketches await confirmation.
- **The build plan** — [`claude/BUILD-PLAN.md`](claude/BUILD-PLAN.md): an installable offline PWA
  on our own website, TypeScript + Svelte, `engine` / `sim` / `app`, determinism rules, the
  capability inventory (`RULES` and `MATCH` done; `APP-SHELL` in progress), risks.
- **The process** — [`claude/DEV_APPROACH.md`](claude/DEV_APPROACH.md) and
  [`claude/dev/`](claude/dev/) with the step template, adopted from Codebase.Net (D-007).
- **The skeleton** ([`claude/dev/001-skeleton/`](claude/dev/001-skeleton/SUMMARY.md)) — workspaces
  `engine`, `app`, `e2e`; one screen showing the game's name from the string table; the static
  build; test projects `unit`, `integration` (Node for the engine, jsdom for the app) and `e2e` (Playwright, Chromium and
  WebKit at both reference sizes, against the built site from a sub-path); engine purity guards.
  The gate is `npm run verify`; the commands are in `CLAUDE.md`.
- **The rules engine** ([`claude/dev/002-rules/`](claude/dev/002-rules/SUMMARY.md)) — Classic and
  Color in `engine/`, no UI: the `sfc32` generator, dice that guard their own holds, scoring with
  the Joker and bonuses, the scorecard and totals; `RollController`, `ScoringController`,
  `ResultController`. Two whole matches and 20,000 random ones play through the controllers.
- **The match** ([`claude/dev/003-match/`](claude/dev/003-match/SUMMARY.md)) — `Match` with 1–4
  seats, turn order, Free game, Battle and Duplicate (own dice per seat; the scenario drawn up
  front), standings with shared places; `TurnController`; keyed seeds (`deriveSeed`). Engine only.

## 2. Last session (2026-11-12)

- Step `001-skeleton` committed (`98a5f23`), step `002-rules` (`63a4d58`), step `003-match` after
  them. None pushed.
- Step `002-rules` designed, revised on review — holding belongs to the die, totals to the card,
  one use case per controller; source folders by purpose (D-010, `DEV_APPROACH.md` §3.1) — and
  executed. Gate passes; every planned break reddens only its own tests; mutation score 98%
  (the four survivors are error-message strings).
- Step `003-match` designed — one new controller, `TurnController`; the user answered ties
  (shared place, 1, 1, 3) and the first mover in Battle (the person), now in `GAME-DESIGN.md`
  §2.2, §7.2 — and executed. Gate passes; four breaks each redden their own tests; mutation 95.7%
  (survivors are error-message strings).

## 3. Next

- **Push** steps 001–003 when asked.
- **Next step** — not chosen. Candidates by `BUILD-PLAN.md` §4: `APP-MATCH` (screens for a match
  against the engine, both layouts) or `BOT-CORE` (the bot's moves and `BotView`).
- Open questions that block nothing yet: the game's path on our website (`BUILD-PLAN.md` §7);
  P-1…P-6 (`DECISIONS.md`); which localizations and from which version.
