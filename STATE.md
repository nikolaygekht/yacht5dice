# Project state

**Updated:** 2026-11-11 · **No step has started. The working process is in place, committed and
pushed; the tree is clean.**

## 1. What is ready

- **The game design** — [`claude/GAME-DESIGN.md`](claude/GAME-DESIGN.md): rules and scoring for
  Classic (13 boxes) and Color (17), the three modes (Free game, Battle, Duplicate), the opponents'
  model, the seven-opponent roster with starting parameters and quirks, calibration and acceptance
  criteria, history of the Yacht family.
- **The interface sketches v1** — [`claude/UI.md`](claude/UI.md), sources in
  [`claude/sketches/`](claude/sketches/), canvas at https://claude.ai/artifact/XpUC9grhHsiokXib9qWkbg:
  phone and full-screen paths from the main menu to scoring, seven portraits.
- **Decisions D-001 to D-008** — [`claude/DECISIONS.md`](claude/DECISIONS.md): English first, two
  layouts, per-language character names, the name *Yacht Dice Game*, the box *Yacht*, documentation
  in English, this working process, and end-to-end tests in Chromium and WebKit. Proposals
  P-1…P-6 from the sketches await confirmation.
- **The build plan** — [`claude/BUILD-PLAN.md`](claude/BUILD-PLAN.md): an installable offline PWA
  on our own website, TypeScript + Svelte, `engine` / `sim` / `app`, determinism rules, the
  capability inventory (all not started), risks.
- **The process** — [`claude/DEV_APPROACH.md`](claude/DEV_APPROACH.md) and
  [`claude/dev/`](claude/dev/) with the step template, adopted from Codebase.Net (D-007).

No code yet.

## 2. Last session (2026-11-11)

- The game renamed *Yacht Dice Game*, and the "5 of a kind" box *Yacht* (D-004, D-005); history of
  the Yacht family added as `GAME-DESIGN.md` Appendix C.
- All project documentation translated to English (D-006).
- Private repository created; `archive/` kept out of it (`35053e2`). Build plan added (`e5820e8`).
- Working process adopted from Codebase.Net (D-007): documents moved under `claude/`, `CLAUDE.md`,
  this file, `DEV_APPROACH.md` and the step template written; hosting set to our own website;
  end-to-end tests limited to Chromium and WebKit, with a Mac over SSH for real Safari (D-008).

## 3. Next

- **Frame the first step.** The natural first capability is `RULES` (P0, `BUILD-PLAN.md` §4): dice,
  combinations, scoring, legal boxes, Joker and totals for Classic and Color — which also sets up the
  repository (`engine` workspace, Vitest). Its `DESIGN.md` and `PLAN.md` come before any code.
- Open questions that block nothing yet: the game's path on our website (`BUILD-PLAN.md` §7);
  P-1…P-6 (`DECISIONS.md`); which localizations and from which version.
