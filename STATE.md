# Project state

**Updated:** 2026-11-20 · **Steps `001-skeleton` to `007-bot-table` are committed and pushed; the
tree is clean.**

## 1. What is ready

- **The game design** — [`claude/GAME-DESIGN.md`](claude/GAME-DESIGN.md): rules and scoring for
  Classic (13 boxes) and Color (17), the three modes (Free game, Battle, Duplicate), the opponents'
  model, the seven-opponent roster with starting parameters and quirks, calibration and acceptance
  criteria, history of the Yacht family.
- **The interface sketches v1** — [`claude/UI.md`](claude/UI.md), sources in
  [`claude/sketches/`](claude/sketches/), canvas at https://claude.ai/artifact/XpUC9grhHsiokXib9qWkbg:
  phone and full-screen paths from the main menu to scoring, seven portraits.
- **Decisions D-001 to D-018** — [`claude/DECISIONS.md`](claude/DECISIONS.md): English first, two
  layouts, per-language character names, the name *Yacht Dice Game*, the box *Yacht*, documentation
  in English, this working process, end-to-end tests in Chromium and WebKit, tests in `test/`
  beside `src/`, source folders by purpose rather than ECB role, the bots' mechanics before any
  screen, in six steps, an exact `E_2` in Color, mutation runs without the volume tests, and simulator runs sized by
  precision, under tsx, how the bot reads the standings, that it reads them for a livelier
  game, not a stronger bot, and mutation testing periodically. Proposals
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
- **Color's search** ([`claude/dev/005-bot-color/`](claude/dev/005-bot-color/SUMMARY.md)) — one
  exact search for both modes over the dice space (6 faces or 18), `E_0` factorized by faces and
  colours; every profile plays Color at its horizon. Node: a horizon-2 Color decision 16 ms,
  Classic 1.1 ms. Engine only.
- **The simulator** ([`claude/dev/006-sim/`](claude/dev/006-sim/SUMMARY.md)) — workspace `sim`
  under `tsx`, on every core: the measured `Reserve` / `UpperTable` for Classic and Color shipped in
  `engine/src/bot/data/`, sized by precision (D-014); per-profile reports; §12's colour boxes.
  The Magister: 243.6 Classic, 333 Color with the measured tables.
- **The standings** ([`claude/dev/007-bot-table/`](claude/dev/007-bot-table/SUMMARY.md)) — the bot
  sees its opponents (Duplicate: as at the round's start), projects every player, gambles behind
  and tightens up ahead within its `riskMax`, closes out on its last turn; real duels in the
  simulator. `BOT-CORE` is done.

## 2. Last session (2026-11-19 – 20)

- **Step `007-bot-table` closed, committed and pushed.** The user's decisions: D-016 (`riskMax` per
  character; opponents as they stand, in Duplicate as at the round's start; the maximum possible
  without Yacht bonuses; real duels), D-017 (the standings are for a livelier game, not a stronger
  bot — the dynamic risk stays, the Magister reads the standings at 0.5, Margo at 1), D-018
  (mutation testing periodically, in one pass).
- Measured: reading the standings at 1 costs the Magister ~9 points and 1.3 points of win share; at
  0.5, ~5 points and 49.3% / 49.9% — accepted. Duels in both modes in the step's `STATE.md`.
- The Duplicate fairness test restated (the person's *current* turn changes nothing) and
  strengthened (its person now plays well, so a leak shows — the break proved it). Four breaks;
  `npm run verify` passes (unit 311, integration 97, e2e 12).
- Earlier, 2026-11-15: steps 004–006 closed, committed and pushed (`1cc1f86`, `ebedfe6`, `215f814`).

## 3. Next

- **Then the bots, in order** — `DECISIONS.md` D-011: 008-bot-character, 009-calibration; the screens (`APP-MATCH`) after.
- Open questions that block nothing yet: the game's path on our website (`BUILD-PLAN.md` §7);
  P-1…P-6 (`DECISIONS.md`); which localizations and from which version.
