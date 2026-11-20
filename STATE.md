# Project state

**Updated:** 2026-11-20 · **Steps `001-skeleton` to `008-bot-character` are committed and pushed.
The tree is clean.**

## 1. What is ready

- **The game design** — [`claude/GAME-DESIGN.md`](claude/GAME-DESIGN.md): rules and scoring for
  Classic (13 boxes) and Color (17), the three modes (Free game, Battle, Duplicate), the opponents'
  model, the seven-opponent roster with starting parameters and quirks, calibration and acceptance
  criteria, history of the Yacht family.
- **The interface sketches v1** — [`claude/UI.md`](claude/UI.md), sources in
  [`claude/sketches/`](claude/sketches/), canvas at https://claude.ai/artifact/XpUC9grhHsiokXib9qWkbg:
  phone and full-screen paths from the main menu to scoring, seven portraits.
- **Decisions D-001 to D-019** — [`claude/DECISIONS.md`](claude/DECISIONS.md): English first, two
  layouts, per-language character names, the name *Yacht Dice Game*, the box *Yacht*, documentation
  in English, this working process, end-to-end tests in Chromium and WebKit, tests in `test/`
  beside `src/`, source folders by purpose rather than ECB role, the bots' mechanics before any
  screen, in six steps, an exact `E_2` in Color, mutation runs without the volume tests, and simulator runs sized by
  precision, under tsx, how the bot reads the standings, that it reads them for a livelier
  game, not a stronger bot, mutation testing periodically, and how the bots' randomness is built. Proposals
  P-1…P-6 from the sketches await confirmation.
- **The build plan** — [`claude/BUILD-PLAN.md`](claude/BUILD-PLAN.md): an installable offline PWA
  on our own website, TypeScript + Svelte, `engine` / `sim` / `app`, determinism rules, the
  capability inventory (`RULES`, `MATCH`, `BOT-CORE` done; `BOT-CHARACTER` done in the engine;
  `SIM` and `APP-SHELL` in progress), risks.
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
- **The bots' character** ([`claude/dev/008-bot-character/`](claude/dev/008-bot-character/SUMMARY.md))
  — §8.8's randomness: a choice among near-equals within `cutoffK × T` (cooler in the endgame), a
  mood per match (a truncated normal), the seven quirks; every decision explains itself (§8.9). The
  engine's own `exp`; the same seed gives the same decisions in Node, Chromium and WebKit. Not yet
  calibrated (009).

## 2. Last session (2026-11-20)

- **Step `008-bot-character` closed, committed and pushed.** The user's decisions: D-019 (the
  engine's own `exp`; the mood a normal with σ = amplitude / 2, truncated at the amplitude; at
  horizon 0 the random choice is the target box; the whole of §8.8–8.9 in one step).
- Measured with every layer on (the step's `STATE.md`): Classic means 157–239, Color 187–327; the
  randomness costs the Magister ≈ 4 points (§10.3 proposes ≤ 3); Mrs. Pemberton level with Timmy in
  Classic and below him in Color; the standings no longer cost the Magister win share (50.1%).
- Four breaks; `npm run verify` passes (unit 361, integration 106, e2e 14). Mutation testing not run
  (D-018) — due at 009's close.
- Earlier the same day: step 007 committed and pushed (`9a68b89`); 004–006 on 2026-11-15
  (`1cc1f86`, `ebedfe6`, `215f814`).

## 3. Next

- **Step 009-calibration** — the last of the bots' steps (`DECISIONS.md` D-011): tune T, the moods,
  the quirks' p, `riskMax` and the profiles to §10.3 with `sim report` / `sim effect`; a mutation
  run at its close. The screens (`APP-MATCH`) after.
- Open questions that block nothing yet: whether the bots are too weak for a person — to judge by
  playing once there are screens, and perhaps a notion of difficulty levels (the user, 2026-11-20:
  the roster as is for now); the game's path on our website (`BUILD-PLAN.md` §7);
  P-1…P-6 (`DECISIONS.md`); which localizations and from which version.
