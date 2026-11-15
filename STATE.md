# Project state

**Updated:** 2026-11-15 · **Steps `001-skeleton` to `004-bot-core` are committed, not pushed; the
tree is clean.**

## 1. What is ready

- **The game design** — [`claude/GAME-DESIGN.md`](claude/GAME-DESIGN.md): rules and scoring for
  Classic (13 boxes) and Color (17), the three modes (Free game, Battle, Duplicate), the opponents'
  model, the seven-opponent roster with starting parameters and quirks, calibration and acceptance
  criteria, history of the Yacht family.
- **The interface sketches v1** — [`claude/UI.md`](claude/UI.md), sources in
  [`claude/sketches/`](claude/sketches/), canvas at https://claude.ai/artifact/XpUC9grhHsiokXib9qWkbg:
  phone and full-screen paths from the main menu to scoring, seven portraits.
- **Decisions D-001 to D-011** — [`claude/DECISIONS.md`](claude/DECISIONS.md): English first, two
  layouts, per-language character names, the name *Yacht Dice Game*, the box *Yacht*, documentation
  in English, this working process, end-to-end tests in Chromium and WebKit, tests in `test/`
  beside `src/`, source folders by purpose rather than ECB role, and the bots' mechanics before any
  screen, in six steps. Proposals
  P-1…P-6 from the sketches await confirmation.
- **The build plan** — [`claude/BUILD-PLAN.md`](claude/BUILD-PLAN.md): an installable offline PWA
  on our own website, TypeScript + Svelte, `engine` / `sim` / `app`, determinism rules, the
  capability inventory (`RULES` and `MATCH` done; `APP-SHELL` and `BOT-CORE` in progress), risks.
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
- **The bot core** ([`claude/dev/004-bot-core/`](claude/dev/004-bot-core/SUMMARY.md)) — `Bot`
  decides by the one model of §8.3–8.5: `V(b, d)`, the hold search over the 252 outcomes (`E_1`,
  `E_2`, `μ + λσ`), horizons 0–2, the seven §9.1 profiles; `BotView` and a read-only `CardView`;
  `BotTurnController.step`. Classic in full, Color at horizon 0; rough starting tables. Engine only.

## 2. Last session (2026-11-15)

- Step `004-bot-core` closed and committed. Mutation survivors in `bot/` 72 → 14 (5 messages, 9 equivalent;
  `bot/` 97.7%, all files 96.9%): the roster test now holds the whole §9.1 table; Blue Flush and
  tie cases in the naive hold got tests; a test with every value below zero; `outcomes` survivors
  were a coverage artefact of its module cache. Three code simplifications, behaviour unchanged.
- The four planned breaks each redden their own tests; coverage of `engine/src/` 100%.
- The gate passed with one caveat: Windows has reserved ports 4114–4213 on this machine, so e2e's
  preview on 4173 fails with `EACCES`; e2e passed on 5174 with the config restored afterwards.
- Earlier, 2026-11-12: steps 001–003 committed (`98a5f23`, `63a4d58`, `0610424`), none pushed;
  004 designed (D-011, μ inside `E_2`, rough tables) and executed up to its close.

## 3. Next

- **The e2e port** — 4173 sits in a range Windows reserved on this machine, so `npm run verify`
  stops at e2e here; the user will choose later: free it (`net stop winnat` / `net start winnat`
  as administrator) or move e2e to another port.
- **Then the bots, in order** — `DECISIONS.md` D-011: 005-bot-color, 006-sim, 007-bot-table,
  008-bot-character, 009-calibration; the screens (`APP-MATCH`) after.
- **Push** steps 001–004 when asked.
- Open questions that block nothing yet: the game's path on our website (`BUILD-PLAN.md` §7);
  P-1…P-6 (`DECISIONS.md`); which localizations and from which version.
