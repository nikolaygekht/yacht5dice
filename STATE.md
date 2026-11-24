# Project state

**Updated:** 2026-11-24 · **Steps `001-skeleton` to `010-match-screen` are committed; `009` and
earlier are pushed, `010` is not yet. The tree is clean.**

## 1. What is ready

- **The game design** — [`claude/GAME-DESIGN.md`](claude/GAME-DESIGN.md): rules and scoring for
  Classic (13 boxes) and Color (17), the three modes (Free game, Battle, Duplicate), the opponents'
  model, the seven-opponent roster with starting parameters and quirks, calibration and acceptance
  criteria, history of the Yacht family.
- **The interface sketches v1** — [`claude/UI.md`](claude/UI.md), sources in
  [`claude/sketches/`](claude/sketches/), canvas at https://claude.ai/artifact/XpUC9grhHsiokXib9qWkbg:
  phone and full-screen paths from the main menu to scoring and the match's end, seven portraits.
- **Decisions D-001 to D-026** — [`claude/DECISIONS.md`](claude/DECISIONS.md): English first, two
  layouts, per-language character names, the name *Yacht Dice Game*, the box *Yacht*, documentation
  in English, this working process, end-to-end tests in Chromium and WebKit, tests in `test/`
  beside `src/`, source folders by purpose rather than ECB role, the bots' mechanics before any
  screen, in six steps, an exact `E_2` in Color, mutation runs without the volume tests, and simulator runs sized by
  precision, under tsx, how the bot reads the standings, that it reads them for a livelier
  game, not a stronger bot, mutation testing periodically, how the bots' randomness is built, three tiers of strength per mode, how Lenny's style is judged, the screens in four steps, P-1–P-3
  adopted, the keyboard, and the end showing the whole card. P-4 awaits the menus (012).
- **The build plan** — [`claude/BUILD-PLAN.md`](claude/BUILD-PLAN.md): an installable offline PWA
  on our own website, TypeScript + Svelte, `engine` / `sim` / `app`, determinism rules, the
  capability inventory (`RULES`, `MATCH`, `BOT-CORE`, `SIM` done; `BOT-CHARACTER` done in the
  engine; `APP-SHELL` and `APP-MATCH` in progress), risks.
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
  engine's own `exp`; the same seed gives the same decisions in Node, Chromium and WebKit.
- **The calibration** ([`claude/dev/009-calibration/`](claude/dev/009-calibration/SUMMARY.md)) —
  three tiers per mode (D-020): every strong bot beats every basic one in ≥ 60% of duels, the
  Magister every strong one beyond the noise, each character keeps its style; `npm run sim -- check
  <mode>` judges §10.3 and passes in both modes. The bots' mechanics are done.
- **The match screen** ([`claude/dev/010-match-screen/`](claude/dev/010-match-screen/SUMMARY.md)) —
  one person plays a whole match alone, Classic or Color (`?rules=color&seed=N`), on a phone (dice
  and card as two panes) and on full screen (side by side), by pointer or by keyboard (D-026); the
  end shows the whole card and plays again (D-025). Fonts served locally. e2e plays it to the end
  in Chromium and WebKit at both sizes.

## 2. Last session (2026-11-24)

- **The screens planned with the user**: four steps (D-022) — 010 the match alone, 011 the bot and
  Battle, 012 the menus, 013 the PWA. P-1, P-2, P-3 adopted (D-023); the keyboard the user's own
  (D-024), then — after playing the built screen by hand — D-026: ← → select, Space holds or
  releases, Enter rolls (and writes in the card), ↓ down to the card, ↑ back.
- **The end screen sketched** on the canvas (`End`, `DeskEnd`, solo and Battle variants); the user:
  the whole card on the phone too, scrolling, buttons not pinned, Enter plays again (D-025).
- **Step `010-match-screen` built, closed and committed** (not yet pushed): `matchView`, `selection`,
  `MatchSession`, the Svelte screen, fonts via `@fontsource`. Five break-the-code checks; one found
  a gap (a card total without the Yacht bonuses passed the seeded e2e) — closed by a layer 2 test.
  The user played it by hand: the keyboard became D-026, and the card follows the chosen box.
  `npm run verify` passes (unit 440, integration 144, e2e 26 + 6 skipped by design).
- Earlier: 008 and 009 committed and pushed (`135a262`, `65a491d`).

## 3. Next

- **Push step 010** when the user asks. To play it: `npm run dev`, `?rules=color` for Color.
- **Step 011-bot-battle** (D-022): the bot in a Web Worker, Battle against one opponent, its line and
  the reason for its move; R2 timed on a phone. `MatchSession` and `matchView` are one seat today —
  to be redesigned for two, not patched (010's `SUMMARY.md`).
- Open questions that block nothing yet: whether the bots are too weak for a person — to judge by
  playing once there are screens, and perhaps a notion of difficulty levels (the user, 2026-11-20:
  the roster as is for now); the game's path on our website (`BUILD-PLAN.md` §7); P-4 (012);
  Esc = Menu on the end screen (012); which localizations and from which version.
