# Project state

**Updated:** 2026-12-03 · **Steps `001-skeleton` to `011-bot-worker` are committed; `010` and
earlier are pushed, `011` is not yet. The tree is clean.**

## 1. What is ready

- **The game design** — [`claude/GAME-DESIGN.md`](claude/GAME-DESIGN.md): rules and scoring for
  Classic (13 boxes) and Color (17), the three modes (Free game, Battle, Duplicate), the opponents'
  model, the seven-opponent roster with starting parameters and quirks, calibration and acceptance
  criteria, history of the Yacht family.
- **The interface sketches v1** — [`claude/UI.md`](claude/UI.md), sources in
  [`claude/sketches/`](claude/sketches/), canvas at https://claude.ai/artifact/XpUC9grhHsiokXib9qWkbg:
  phone and full-screen paths from the main menu to scoring and the match's end, seven portraits.
- **Decisions D-001 to D-031** — [`claude/DECISIONS.md`](claude/DECISIONS.md): English first, two
  layouts, per-language character names, the name *Yacht Dice Game*, the box *Yacht*, documentation
  in English, this working process, end-to-end tests in Chromium and WebKit, tests in `test/`
  beside `src/`, source folders by purpose rather than ECB role, the bots' mechanics before any
  screen, in six steps, an exact `E_2` in Color, mutation runs without the volume tests, and simulator runs sized by
  precision, under tsx, how the bot reads the standings, that it reads them for a livelier
  game, not a stronger bot, mutation testing periodically, how the bots' randomness is built, three tiers of strength per mode, how Lenny's style is judged, the screens in four steps, P-1–P-3
  adopted, the keyboard, and the end showing the whole card; 011 split in two, the bot's turn shown
  step by step with its reason in detail, the worker's decoder holding the bot's seeds, the page
  deciding if the worker fails, the bot's time budget the pace of its turn and phones measured over
  https. P-4 awaits the menus (013).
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
  Samsung Galaxy S23 and an iPhone 17 Pro, over https (D-031). Not used by the screen yet: 012.

## 2. Last session (2026-12-03)

- **Step 010 pushed** (`240b8e9`).
- **Step 011 split with the user** (D-027): `011-bot-worker`, `012-battle-screen`, the menus `013`,
  the PWA `014`. The bot's turn on screen decided for 012 (D-028): step by step in the tray, about
  0.7 s a step, a tap or Enter skips; the reason in detail; the portraits ported in 012.
- **Step `011-bot-worker` designed, built, closed and committed** (not yet pushed). Found while designing: the
  decision seeds on the wire are the match seed in another form (`deriveSeed` is a bijection) — the
  worker's decoder holds them, the bot gets streams (D-029); a failed worker — the page decides
  (D-030). Five break-the-code checks redden the intended tests. `npm run verify` passes (unit 497,
  integration 186, e2e 30 + 10 skipped by design).
- **R2 measured** on desktops, a Samsung Galaxy S23 and an iPhone 17 Pro, finally over https from
  the user's server (`https://home.gekht.us/e/yacht-bench/`). The iPhone first read ten times slower
  — every line, a plain loop too — over plain http from a local address; over https it is the
  fastest of all (6 ms warm, 52 ms cold). The budget is now the pace of the bot's turn,
  100 ms the warm target; phones are measured over https (D-031, `CLAUDE.md`'s gotchas).

## 3. Next

- **Push step 011** when the user asks.
- **Two answers awaited from the user**: whether "a phone is measured over https" stands as a
  decision (D-031 marks it Claude's proposal; an iPhone run over plain http again would make the
  cause two switches, not one); whether `app/src/bench/phases.ts` and its Phases button stay as a
  tool or go.
- **Step 012-battle-screen** (D-027, D-028): starts with the bot's turn and its reason sketched on
  the canvas. `MatchSession` and `matchView` are one seat today — to be redesigned for several, not
  patched (010's `SUMMARY.md`); the worker started with the app (011's `SUMMARY.md`).
- Mutation testing — the next periodic run takes in `wire.ts` and `WorkerDecider.ts` (D-018).
- Open questions that block nothing yet: whether the bots are too weak for a person — to judge by
  playing once there are screens, and perhaps a notion of difficulty levels (the user, 2026-11-20:
  the roster as is for now); the game's path on our website (`BUILD-PLAN.md` §7); P-4 (013);
  Esc = Menu on the end screen (013); which localizations and from which version.
