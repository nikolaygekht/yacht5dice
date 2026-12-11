# Project state

**Updated:** 2026-12-11 · **Steps `001-skeleton` to `015-menus` are committed and pushed. The tree
is clean.**

## 1. What is ready

- **The game design** — [`claude/GAME-DESIGN.md`](claude/GAME-DESIGN.md): rules and scoring for
  Classic (13 boxes) and Color (17), the three modes (Free game, Battle, Duplicate), the opponents'
  model, the seven-opponent roster with starting parameters and quirks, calibration and acceptance
  criteria, history of the Yacht family.
- **The interface sketches v1** — [`claude/UI.md`](claude/UI.md), sources in
  [`claude/sketches/`](claude/sketches/), canvas at https://claude.ai/artifact/9yvrQVzMJkgVjyLAz8JCn7:
  phone and full-screen paths from the main menu to scoring and the match's end, seven portraits.
- **Decisions D-001 to D-041** — [`claude/DECISIONS.md`](claude/DECISIONS.md): English first, two
  layouts, per-language character names, the name *Yacht Dice Game*, the box *Yacht*, documentation
  in English, this working process, end-to-end tests in Chromium and WebKit, tests in `test/`
  beside `src/`, source folders by purpose rather than ECB role, the bots' mechanics before any
  screen, in six steps, an exact `E_2` in Color, mutation runs without the volume tests, and simulator runs sized by
  precision, under tsx, how the bot reads the standings, that it reads them for a livelier
  game, not a stronger bot, mutation testing periodically, how the bots' randomness is built, three tiers of strength per mode, how Lenny's style is judged, the screens in four steps, P-1–P-3
  adopted, the keyboard, and the end showing the whole card; 011 split in two, the bot's turn shown
  step by step with its reason in detail, the worker's decoder holding the bot's seeds, the page
  deciding if the worker fails, the bot's time budget the pace of its turn and phones measured over
  https; English only for now (D-032); the bot's alternatives for debugging only (D-033); a bot that cannot decide writes
  its dice in the box that scores most (D-034); the characters play silently for now (D-035). P-4
  adopted with the menus (D-041), the modes after them (D-040); the bots' risk to be fixed first, in 013 (D-036); the full screen from
  960 px (D-039).
- **The build plan** — [`claude/BUILD-PLAN.md`](claude/BUILD-PLAN.md): an installable offline PWA
  on our own website, TypeScript + Svelte, `engine` / `sim` / `app`, determinism rules, the
  capability inventory (`RULES`, `MATCH`, `BOT-CORE`, `SIM` done; `BOT-CHARACTER` done in the
  engine; `APP-SHELL` and `APP-MATCH` in progress), risks (R2 closed).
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

- **The bot in a worker** ([`claude/dev/011-bot-worker/`](claude/dev/011-bot-worker/SUMMARY.md))
  — the bot's turn as question and answer (`BotTurnController.question` / `apply`), a plain wire
  form whose decoder turns the seeds into streams (D-029), `Answerer`; in the app `WorkerDecider`
  over a Web Worker, the page deciding from the first failure on (D-030). A real worker decides as
  Node does in Chromium and WebKit. R2 closed: the worst decision 7–19 ms warm on desktops, a
  Samsung Galaxy S23 and an iPhone 17 Pro, over https (D-031).
- **The Battle screen** ([`claude/dev/012-battle-screen/`](claude/dev/012-battle-screen/SUMMARY.md))
  — a person plays a Battle against one bot (`?opponent=margo`, `?debug` for its options): its turn
  in the tray a beat at a time, its move and aim, Enter or the button to skip; its panel, portrait
  and card column; the Battle end. The bot decides in the app's worker; e2e plays a Battle to the
  end in Chromium and WebKit at both sizes, and Margo's card equals the engine's in Node.
- **No dominated choice** ([`claude/dev/013-bot-risk/`](claude/dev/013-bot-risk/SUMMARY.md)) — a
  bot never chooses an option another beats in every outcome, by `μ + λσ` or by layer 1 (D-036–
  D-038; `GAME-DESIGN.md` §8.4); `npm run sim -- dominance <mode>` counts them: 0 in both modes, from
  0.7–0.9% by the criterion and 44–45% by layer 1. The weak grew; Mrs. Pemberton's and Lenny's T
  recalibrated; `sim check` passes in both modes.
- **The full screen at any width** ([`claude/dev/014-fluid-layout/`](claude/dev/014-fluid-layout/SUMMARY.md))
  — from 1440 down to 960 px the side column and the card shrink to their floors and the middle
  column scales as one picture. Below 960 the phone layout is used, in a centred column up to 560 px
  (D-039). e2e checks it at 960×655 and 959×655.
- **The menus** ([`claude/dev/015-menus/`](claude/dev/015-menus/SUMMARY.md)) — the game opens on
  its main menu: New game, the other items shown "soon", the opponents with their tiers; the new game
  (P-4: one screen on full screen, two steps on a phone) for the solo Free game and Battle; leaving a
  match asks first. A session per match, closed when left. An address naming a match still opens it
  directly (D-040, D-041).

## 2. Last session (2026-12-11)

- **Step `014-fluid-layout`**, found by the user in a window of about 978×655: the full screen
  squashed its dice into strips. Decided (**D-039**): the full screen scales from 1440 down to
  960 px; below 960 the phone layout is used, in a centred column up to 560 px. Built: the columns
  are proportional with floors, and the middle column scales as one picture (the dice, the gaps, the
  end's figures). With `?debug` the bot's options stack. `layout.spec.ts` checks 960×655 and
  959×655. The user looked at it by hand; the step closed and committed. The menus are renumbered
  to 015 and the PWA to 016. The commit was amended before the push: Python edits had turned eight
  files to CRLF.
- **Step `015-menus`**: the menus split from the modes (**D-040**: Duplicate and Free game for
  several are 016, the PWA 017), and how they behave (**D-041**: P-4 adopted, every item shown and
  the missing ones "soon", Quit dropped, tiers instead of levels, leaving asks first, a bare address
  opens the menu). The sketches changed and the canvas republished; the user reviewed them. Built:
  the main menu, the new game, the opponent's choice, the leave question, a session per match.
  `npm run verify` green (unit 610, integration 225, e2e 64). Shown to the user and kept as built:
  Esc at a match's end goes straight to the menu; a bot's turn plays on behind the open question.

## 3. Next

- **Step 016** — Duplicate and Free game for up to four seats on the match screen, sketched first
  (D-040). Then **017** the PWA.
- Mutation testing — the next periodic run takes in `dominance.ts`, `Bot.ts`, `wire.ts`,
  `WorkerDecider.ts`, `MatchSession.ts`, `navigation.ts` (D-018).
- Open questions that block nothing yet: whether the bots are too weak for a person — to judge by
  playing (the user, 2026-11-20: the roster as is for now); the game's path on our website
  (`BUILD-PLAN.md` §7).
