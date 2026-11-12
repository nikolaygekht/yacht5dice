# Project state

**Updated:** 2026-11-12 · **Step `001-skeleton` is complete, its gate passes, and it is committed; the
tree is clean. Not pushed.**

## 1. What is ready

- **The game design** — [`claude/GAME-DESIGN.md`](claude/GAME-DESIGN.md): rules and scoring for
  Classic (13 boxes) and Color (17), the three modes (Free game, Battle, Duplicate), the opponents'
  model, the seven-opponent roster with starting parameters and quirks, calibration and acceptance
  criteria, history of the Yacht family.
- **The interface sketches v1** — [`claude/UI.md`](claude/UI.md), sources in
  [`claude/sketches/`](claude/sketches/), canvas at https://claude.ai/artifact/XpUC9grhHsiokXib9qWkbg:
  phone and full-screen paths from the main menu to scoring, seven portraits.
- **Decisions D-001 to D-009** — [`claude/DECISIONS.md`](claude/DECISIONS.md): English first, two
  layouts, per-language character names, the name *Yacht Dice Game*, the box *Yacht*, documentation
  in English, this working process, end-to-end tests in Chromium and WebKit, and tests in `test/`
  beside `src/`. Proposals
  P-1…P-6 from the sketches await confirmation.
- **The build plan** — [`claude/BUILD-PLAN.md`](claude/BUILD-PLAN.md): an installable offline PWA
  on our own website, TypeScript + Svelte, `engine` / `sim` / `app`, determinism rules, the
  capability inventory (`APP-SHELL` in progress, the rest not started), risks.
- **The process** — [`claude/DEV_APPROACH.md`](claude/DEV_APPROACH.md) and
  [`claude/dev/`](claude/dev/) with the step template, adopted from Codebase.Net (D-007).
- **The skeleton** ([`claude/dev/001-skeleton/`](claude/dev/001-skeleton/SUMMARY.md)) — workspaces
  `engine`, `app`, `e2e`; one screen showing the game's name from the string table; the static
  build; test projects `unit` (Node), `integration` (jsdom) and `e2e` (Playwright, Chromium and
  WebKit at both reference sizes, against the built site from a sub-path); engine purity guards.
  The gate is `npm run verify`; the commands are in `CLAUDE.md`.

## 2. Last session (2026-11-12)

- Step `001-skeleton` framed, designed, planned and executed. The gate passes in the working tree and
  in a fresh copy of the files to be committed; every planned break reddens exactly the named checks.
- Tests live in `test/unit/` and `test/integration/` beside `src/` (D-009); `DEV_APPROACH.md` §4
  names the Vitest projects.
- TypeScript stays on 6.0: `typescript-eslint` and `svelte-check` do not support 7 yet.
- `npm audit` shows two build-tool-only findings (`minimatch`, `deepmerge`); recorded in the step's
  `STATE.md`.

## 3. Next

- **Push** step 001 when asked.
- Then frame `RULES` (P0, `BUILD-PLAN.md` §4): dice, combinations, scoring, legal boxes, Joker and
  totals for Classic and Color — the first real `engine` modules; it decides whether `version()`
  stays.
- Open questions that block nothing yet: the game's path on our website (`BUILD-PLAN.md` §7);
  P-1…P-6 (`DECISIONS.md`); which localizations and from which version.
