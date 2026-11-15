# Project state

**Updated:** 2026-11-15 · **Steps `001-skeleton` to `005-bot-color` are committed; 001–004 pushed,
005 not. The tree is clean.**

## 1. What is ready

- **The game design** — [`claude/GAME-DESIGN.md`](claude/GAME-DESIGN.md): rules and scoring for
  Classic (13 boxes) and Color (17), the three modes (Free game, Battle, Duplicate), the opponents'
  model, the seven-opponent roster with starting parameters and quirks, calibration and acceptance
  criteria, history of the Yacht family.
- **The interface sketches v1** — [`claude/UI.md`](claude/UI.md), sources in
  [`claude/sketches/`](claude/sketches/), canvas at https://claude.ai/artifact/XpUC9grhHsiokXib9qWkbg:
  phone and full-screen paths from the main menu to scoring, seven portraits.
- **Decisions D-001 to D-013** — [`claude/DECISIONS.md`](claude/DECISIONS.md): English first, two
  layouts, per-language character names, the name *Yacht Dice Game*, the box *Yacht*, documentation
  in English, this working process, end-to-end tests in Chromium and WebKit, tests in `test/`
  beside `src/`, source folders by purpose rather than ECB role, the bots' mechanics before any
  screen, in six steps, an exact `E_2` in Color, and mutation runs without the volume tests. Proposals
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

## 2. Last session (2026-11-15)

- Step `004-bot-core` closed and committed. Mutation survivors in `bot/` 72 → 14 (5 messages, 9 equivalent;
  `bot/` 97.7%, all files 96.9%): the roster test now holds the whole §9.1 table; Blue Flush and
  tie cases in the naive hold got tests; a test with every value below zero; `outcomes` survivors
  were a coverage artefact of its module cache. Three code simplifications, behaviour unchanged.
- The four planned breaks each redden their own tests; coverage of `engine/src/` 100%.
- Steps 001–004 pushed (`main` at `1cc1f86`).
- Windows had reserved ports 4114–4213 on this machine, so e2e's preview on 4173 failed with
  `EACCES`. The e2e port is now 6173 (`e2e/playwright.config.ts`, reason in its comment);
  `npm run verify` passes in full.
- Step `005-bot-color` designed and planned. The user chose an **exact** `E_2` in Color (D-012):
  the expectation is built by adding one die at a time over the kept multisets (33,649 in Color),
  ≈ 17 ms in a Node spike; Classic moves onto the same search. Timing in Node now; browser and phone
  in `APP-MATCH`. `GAME-DESIGN.md` §8.4, §8.10, §13 q.6 and `BUILD-PLAN.md` R2 updated.
- Step `005-bot-color` executed, closed and committed (with the e2e port and D-013): C1–C6 green; Color decision 16 ms, whole Color match
  0.43 s; Classic 15× faster than in 004. Four breaks each redden their own tests. `npm run verify`
  passes.
- Mutation runs leave out the tests that play whole matches in volume (D-013, the user's
  decision): they move to `*.matches.test.ts`, `npm run mutation` reads `vitest.mutation.config.ts`
  — 2 min instead of 24; 96.5%, the 36 survivors explained (20 messages, 16 equivalent).
- Earlier, 2026-11-12: steps 001–003 committed (`98a5f23`, `63a4d58`, `0610424`), none pushed;
  004 designed (D-011, μ inside `E_2`, rough tables) and executed up to its close.

## 3. Next

- **Push** step 005 when asked.
- **Then the bots, in order** — `DECISIONS.md` D-011: 006-sim, 007-bot-table,
  008-bot-character, 009-calibration; the screens (`APP-MATCH`) after.
- Open questions that block nothing yet: the game's path on our website (`BUILD-PLAN.md` §7);
  P-1…P-6 (`DECISIONS.md`); which localizations and from which version.
