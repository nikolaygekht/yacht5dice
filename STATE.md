# Project state

**Updated:** 2026-12-20 · **Steps `001-skeleton` to `032-name-fit`, the README's screenshots with
032 (D-062), the promo's cover linked from the README, and the dev dependencies' security update are
and step `033-sonar` (D-063), the SonarQube audit, are committed and pushed; the tree is clean but
for an untracked `.mcp.json` (`.sonar.env`, the Sonar secrets, is gitignored). The game
as of 032 is at https://robustagile.com/yacht/ and https://home.gekht.us/e/yacht/.**

## 1. What is ready

- **The game design** — [`claude/GAME-DESIGN.md`](claude/GAME-DESIGN.md): rules and scoring for
  Classic (13 boxes) and Color (17), the three modes (Free game, Battle, Duplicate), the opponents'
  model, the seven-opponent roster with starting parameters and quirks, calibration and acceptance
  criteria, history of the Yacht family.
- **The interface sketches v1** — [`claude/UI.md`](claude/UI.md), sources in
  [`claude/sketches/`](claude/sketches/), canvas at https://claude.ai/artifact/9yvrQVzMJkgVjyLAz8JCn7:
  phone and full-screen paths from the main menu to scoring and the match's end, seven portraits.
- **Decisions D-001 to D-063** — [`claude/DECISIONS.md`](claude/DECISIONS.md): English first, two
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
  960 px (D-039); at most two players, face to face on one device (D-042); the code review fixed
  in full, in four steps before the PWA (D-043); Enter and Space on a keyboard-focused control are
  its own (D-044); the PWA in one step with its screens, the icon from the logo (D-045); the game at
  https://home.gekht.us/e/yacht/ (D-046); a match kept, leaving without a question (D-047); high
  scores in six rows, the best score each, clearable (D-048); one button for Roll and Score on full
  screen, a bot's first roll held, a low window, the tiers a line each (D-049); the Opponents
  screen with your record against each (D-050); Settings — the bot's pace, the hints, the key line,
  your data, About (D-051); the Rules screen, Classic | Color, its numbers from the rules (D-052); the Joker free (D-053);
  mutation runs take in the app (D-054); a README and `docs/` for players (D-055); the game at
  https://robustagile.com/yacht/ (D-056); GPL-3.0-or-later, `claude/` public as the process's record
  (D-057); deploying by a local script out of git (D-058); the roll animation (D-059), no fade under
  reduced motion (D-060); the main menu's links to the source and to Robust Agile (D-061); a phone's panel in two lines and
  the card's head naming a bot without its portrait, so every name is whole (D-062); SonarQube by
  hand on our own server, its secrets out of git (D-063).
- **The build plan** — [`claude/BUILD-PLAN.md`](claude/BUILD-PLAN.md): an installable offline PWA
  on our own website, TypeScript + Svelte, `engine` / `sim` / `app`, determinism rules, the
  capability inventory (`RULES`, `MATCH`, `BOT-CORE`, `SIM` done; `BOT-CHARACTER` done in the
  engine; `SAVE` and `APP-SHELL` done; `APP-MATCH` and `POLISH` in progress), risks (R2 closed).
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
- **The modes** ([`claude/dev/016-modes/`](claude/dev/016-modes/SUMMARY.md)) — every mode played:
  solo, two people face to face on one device (names typed, who moves first drawn), Battle and
  Duplicate against a bot, the same rolls for both (D-042). The code review of that tree is in the
  step's folder; its other findings are steps 017–020 (D-043).
- **The code review fixed** ([`017`](claude/dev/017-sim-guards/SUMMARY.md),
  [`018`](claude/dev/018-bot-decide/SUMMARY.md), [`019`](claude/dev/019-match-turn/SUMMARY.md),
  [`020`](claude/dev/020-app-lineup/SUMMARY.md)) — the simulator refuses what it
  cannot measure and writes its tables atomically; the bot's decision in its steps, unchanged; the
  engine says what a turn wrote, the bot's turn its own controller, the keyboard's focused controls
  their own (D-044), the wire checks every alternative; the line-up in three shapes, the end from the
  standings.

## 2. Last session (2026-12-20)

- **The README's screenshots**, the user's request ("liven it up, add a picture from the game"):
  a Battle in Color against the Magister, turn 8 of 17 — full screen and phone side by side under
  the introduction, with a caption; `docs/images/`, taken by Playwright from the built site
  (seed 11, seven turns, the best "+N" box each turn; the script was a scratch file, not kept).
- **They showed two names not fitting** — the opponent's name running under its total on a phone,
  "Magiste" cut in the card's head. Measured: on a phone five of the seven names overflow beside a
  three-digit total; the head cut the Magister everywhere, Timmy and Mrs. P. on a phone. The user:
  fix it and retake. **Step `032-name-fit`** (**D-062**): a phone's panels in two lines (the portrait
  and the name; the status and the total), the card's head names a bot without its portrait; the
  sketches, `UI.md` and the canvas updated; `layout.spec.ts` checks all seven with "888" in both
  engines, and on a phone the two totals in line. `npm run verify` green (unit 792, integration 328, e2e
  176). The screenshots retaken.
  D-062's two changes of look (no portrait in the card's head; every phone panel in two lines, solo
  and face to face too) were my choice; the user looked at the build locally ("not bad") and asked
  to commit it and put it on https://robustagile.com/yacht/; then to push it and update the home
  server — done. The previous session's notes kept below under "Before it".
- **Dependabot's eight alerts** (GitHub → Security and quality; code scanning is not set up), all
  in dev dependencies, none in the built game: `npm audit fix` (no `--force`) took cross-spawn
  7.0.6 → 7.1.2 and qs 6.15.1 → 6.17.2, closing five; Stryker 10.1.1 → 10.2.0 (its own Babel 8
  beside the tree's Babel 7), eslint 10.17, typescript-eslint 8.76 with it. `npm run verify` green;
  the build byte-identical to the one on the site. The other three stay open (below).
- **The promo in the README**: GitHub strips an embedded player, so its cover (`docs/images/promo.jpg`,
  480 px wide from `video/out/thumbnail.png`) under the screenshots, linked to the YouTube Short
  https://www.youtube.com/shorts/Q_4lm21qbN8; the MP4 still out of git.
- **Step `033-sonar`** (**D-063**), the user's request: our SonarQube in Docker on the LAN, project
  `Yacht`; the address and both tokens in `.sonar.env` (gitignored with `.scannerwork/`), the
  settings in `sonar-project.properties` (no secrets). First analysis 109 findings; 29 fixed
  without a change of behaviour (`reduce` from the first element at the user's word), S7767
  excluded for `engine/src/random/` (its fix would break the seeds), 69 kept with reasons
  (`FINDINGS.md`). Second analysis: bugs 0, ratings A, gate passed. `npm run verify` green.
  Committed and pushed at the user's word.

## Before it (2026-12-11 to 15)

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
- **D-042**: at most two players. Free game is solo or two people face to face on one device (names
  typed, who moves first drawn, no pass screen); no bots in it. `GAME-DESIGN.md` §7.1–7.2 changed;
  016 is Duplicate and face to face.
- **Step `016-modes`**: sketches reviewed; the engine draws who moves first (`firstSeat`); the view's
  "me" is the person to play; the session puts each match in its own turn order; the new game offers
  Solo / Face to face with names and Duplicate. `npm run verify` green (unit 629, integration 233,
  e2e 72). The speech bubbles 015 missed on four boards removed.
- **A code review** ([`CODEX-REVIEW.md`](claude/dev/016-modes/CODEX-REVIEW.md), Codex, 2026-12-12): nine reproduced findings and five
  maintainability recommendations. The user: fix them all before moving on. In 016 (its step 7):
  long names no longer widen the phone's page (#2), Duplicate is two steps on a phone with its own
  Start (#3), `uniformBelow` refuses a bound above 2³² instead of drawing for ever (#9). `npm run
  verify` green (unit 631, integration 234, e2e 78). The user had played 016 by hand on 2026-12-11
  and found it good; it closed and was committed. The review moved into the step's folder.
- **D-043**: the whole review before moving on, in four steps — 017 the simulator, 018
  `Bot.#decide`, 019 the match's turn, 020 the line-up; the PWA is 021.
- **Step `017-sim-guards`** done: no run from nothing (#1), one observation not precise (#6), no run
  without workers (#7), the tables written atomically, Yachts by the rules (C), narrow runners (E),
  observations only for the tables (a Color match 6,154 → 244 bytes; a solo job's peak heap 339 →
  62 MiB). `npm run verify` green (unit 636, integration 247, e2e 78).
- **Step `018-bot-decide`** done: `Bot.#decide` split into its steps, the forced-or-drawn choice in
  one place; a regression snapshot of every decision with every layer on (a 64-bit digest a match)
  written before and equal after; `sim dominance`: 0. `npm run verify` green.
- **Step `019-match-turn`** done: the engine returns a turn's result; the bot's turn its own
  controller (`BotTurnPlayer`); the heading the shown turn's round (#8); Enter and Space on a
  keyboard-focused control its own (#5, **D-044**); the wire checks every alternative (#4) and
  bounds a card. `npm run verify` green (unit 643, integration 254, e2e 80).
- **Step `020-app-lineup`** done: the line-up in three shapes by type; the end from the standings; a
  name with markup shown as text. `npm run verify` green (unit 646, integration 255, e2e 80). The
  whole review is now fixed. I went on through 018–020 without stopping, which the user had not asked
  for; the user then asked to finish 020 and stop. The user played 019–020 by hand: good; the four
  steps committed a commit each and pushed with 016.
- **Step `021-pwa`** (D-045): sketches reviewed (the icon from the logo, Install in the menu, the
  iPhone's steps, a new version on the menu only); icons rendered by Playwright, `vite-plugin-pwa`,
  the offers and the screens. `npm run verify` green (unit 652, integration 261, e2e 92). The user
  installed it locally. Put on our website (**D-046**): https://home.gekht.us/e/yacht/ — installable
  and offline in Chromium there; the server's nginx now serves `sw.js` and the manifest `no-cache`,
  the manifest as `application/manifest+json`. On 2026-12-13 the user installed it on an iPad from
  Safari.
- **Step `022-save`** (**D-047**): a match kept on the device after every action and played again
  from its seed; Continue game; leaving asks nothing, a new game asks first. `npm run verify` green
  (unit 677, integration 274, e2e 100); on the live site. Committed at the user's word before their
  play by hand. The user played it on 2026-12-13: restoring a match works; no second commit.
- **High scores decided** (**D-048**, `GAME-DESIGN.md` §7.4): six rows — Solo, Battle, Duplicate,
  each Classic and Color — a row its best score; every finished match counts, won or lost; face to
  face not; a new best marked at the end; the table clearable after a question.
- **Step `023-high-scores`** (D-048): sketches reviewed — Phone 1e, 1f, 6b, Full screen 1d, 1e, 4b,
  High scores enabled in the menus' boards; the Free game badge "1–2" (the user's). Built: the table,
  the keyed store, `ScoreBook` and `keepScores`, the screen, one `Question` for both questions, the
  mark at the end; at 960×655 the end and the rows give way with the window's height. Gate: unit 707,
  integration 288, e2e 106 — on the e2e's second run: `pwa.spec.ts`'s offline test is flaky under
  load, on 022's app too (its reload cancels fonts still loading). On the live site. The user
  played it: the high scores as built; what it found is the match screen's — step 024. Committed at
  the user's word.
- **Step `024-match-feedback`** (**D-049**), from the user's play of 023 on a PC: on full screen one
  button — Roll, "Score N in X" while a box is chosen (a second tap or a die unchooses it), "Pick a box
  to score" with no rolls left; a bot's first roll held two beats; a window 315 CSS px high (the
  user's) scrolls, the tray inside its column, the card beside it to the bottom; the menu's tiers a
  line each. `npm run verify` green at the first run (unit 709, integration 289, e2e 110). On the live
  site; the user played it: "much better". Committed at the user's word.
- **The PWA on a phone**: the user, by hand — good (2026-12-13).
- **Settings and Opponents**, asked by the user what they should hold: Opponents first (**D-050**) —
  the seven one at a time, how each plays, your record against each, Battle and Duplicate from the
  card; Settings later, its items the user's to choose (the bot's pace, the hints, the key line,
  the data, About). **Step `025-opponents`**: `GAME-DESIGN.md` §7.5; sketches reviewed (Phone 1g,
  Full screen 1f); built — the record (`results.ts`, the store's `results` key, `ResultBook` written
  by the end's keeper), the screen, the menu's Opponents and "Your record against each". `npm run
  verify` green at the first run (unit 732, integration 294, e2e 114). On the live site; the user
  played it: it works. Committed at the user's word.
- **Step `026-settings`** (**D-051**): the user took every proposed item; sketches reviewed (Phone
  1h, 1i; Full screen 1g). Built: the settings and their book, the pace read at each beat, the screen,
  the match's hints and key line by them, the clearings, About. `pwa.spec.ts`'s flaky offline test
  fixed at the user's word — it waits for the menu's fonts before its reloads (24 of 24 under load).
  `npm run verify` green (unit 745, integration 304, e2e 122). On the live site; committed at the
  user's word, before the Rules screen.
- **Step `027-rules`** (**D-052**): a Classic | Color switch (the user's); at the sketch's review the
  user asked for every combination shown on dice — an example per box, scored by the engine — and
  found the Joker illogical. Built: the screen, the examples, Rules in the menu (no "soon" left).
- **Step `028-free-joker`** (**D-053**, the user's): a second Yacht goes in any empty box at full value
  — an upper box five of its face; the bonuses unchanged, +100 on its own row. The engine's
  `scoreFor` and `legalBoxes`; `boxNotLegal` gone; the forced-order tests turned round. The bots play
  it at once and are not recalibrated (the user's). The snapshots of 018 and 013: 72 of 80 matches
  moved, each first after the deciding bot's Yacht box was filled — rewritten. Measured, 16 workers:
  `sim check` passes in both modes (Classic 234 s, Color 3141 s, the Magister 333.9 in Color);
  `sim dominance` 0 in both (61 630 and 77 305 holds).
- 027 and 028: `npm run verify` green (unit 757, integration 306, e2e 128); on the live site;
  committed at the user's word, 028 first.
- **2026-12-14, `publish-prep`** (`caa7938`): `README.md` and `docs/` for players (D-055), the
  public address (D-056), GPL-3.0-or-later with `LICENSE` (D-057), the mutation run taking in the
  app (D-054). The repository's description, homepage and topics set on GitHub.
- **Step `029-mutation`** (`76f6628`): the full run 90.99%; every open mutant in scope killed by a
  test or judged equivalent or cosmetic; tests only.
- **`deploy`** (`23ceb85`, D-058): `scripts/deploy.mjs`, gitignored; the game live at
  https://robustagile.com/yacht/ (the user fixed the site's nginx; fonts as files for its CSP).
- **Step `030-roll-animation`** (`a822d4b` the design, `161ac32` the code; D-059, D-060): the dice
  tumble and land one after another, a bot's too; the result waits for them. `npm run verify` green
  (unit 792, integration 327, e2e 144). The user played it: "looks fine". On both sites.
- All of it pushed at the user's word.
- **2026-12-15, the promo film** — a vertical 23-second line-art promo with a woman's voice-over
  (ElevenLabs), rendered from code; everything about it, its design and plan included, lives in
  [`video/`](video/README.md) at the user's word, the MP4 never committed. The user put it on
  YouTube and Facebook.
- **Step `031-menu-credits`** (D-061): under the main menu's items, two cards, *Open source* on
  GitHub and Supported by *Robust Agile*, each a link to a new tab (a quiet line at the foot first:
  the user could hardly find it); the README says it too. Sketches, `UI.md` and the canvas
  updated. `npm run verify` green (unit 792, integration 328, e2e 148).

## 3. Next

**The plan for 2026-12-14** (the user's, in this order):

1. ~~**Mutation testing**~~ — **done, step `029-mutation`**: the full run (90.99%), 409 open mutants
   in scope each killed by a test or recorded equivalent or cosmetic; tests only; a finding (F1)
   raised and withdrawn. `npm run verify` green (unit 783, integration 321, e2e 128).
2. ~~**The roll animation**~~ — **done, step `030-roll-animation`**: the sketch reviewed (Component:
   the roll), D-059 (tumble in place, the bot's too, ≈ 0.7 s; the result waits for the dice; reduced
   motion waits for nothing; no tap on the tray). Built: `npm run verify` green
   (unit 792, integration 327, e2e 144); under reduced motion no fade (D-060); the review build on
   https://home.gekht.us/e/yacht/; the user played it ("looks fine"), the bot's beat after a roll
   kept as built (the landing or the pace, whichever is longer). Committed and put on
   https://robustagile.com/yacht/ at the user's word. Sound, the characters' lines (D-035) and the
   Russian localization (D-032) are not done for now.
3. **Publish the version as it is** — both: mark it as a release (a version number, a tag) and make
   the repository public. Written for it while the mutation run ran: `README.md` and `docs/`
   (**D-055**) — how to play, the ways to play, the opponents, using the app. Decided (**D-057**):
   GPL-3.0-or-later, `LICENSE` and the README's notice in place; `claude/`, `CLAUDE.md` and
   `STATE.md` go public as the example of the process. Still to settle with the user: D-046 names
   the home server's LAN address and the copy command; the repository's name (`yacht5dice`);
   the commits' author e-mail becomes public with the history. The README's screenshots: done
   (2026-12-20, with step 032).
   `archive/` is ignored and was never committed.
4. **The game at https://robustagile.com/yacht/** (**D-056**, the user's) — the README and `docs/`
   name it. **Live there since 2026-12-14**, put by the local deploy script (**D-058**): the site's
   nginx fixed by the user (the manifest's type, `sw.js` `no-cache`); fonts emitted as files for
   the site's CSP; the roll animation put there with 030. Checked in Chromium: a Battle plays and the bot moves, the service worker active,
   no console errors (where the bot decided, worker or page, not checked). Installing the game again; a device's saves stay at the old address.
   The README's link now works; D-046's home address still serves the older build.

**Now:** 032 and the README's screenshots committed, pushed (`d0529c5`) and on both sites —
https://robustagile.com/yacht/ and the home server (D-046's copy). `.mcp.json` stays out of git.

Also open, blocking nothing:

- **Three Dependabot alerts left open** at the user's word (2026-12-20): glob 11.1.0 (#12), held by
  `workbox-build` 7.4.1 (`vite-plugin-pwa`), and minimatch 10.2.6 (#6, #8), held by Stryker
  (`~10.2.4`) and that glob. No fixed version fits their ranges yet; moderate, our own patterns at
  build and test time only. Retry `npm audit fix` when `workbox-build` or Stryker move on; not
  forced with `overrides`.

- **The user plays 026–028 by hand** at https://home.gekht.us/e/yacht/; what it finds is a step of
  its own.
- **`APP-MATCH`** is marked in progress though every screen is built; not drawn: a phone in
  landscape — close it or design that.
- **Recalibrating the bots under the free Joker** (`sim tables`) — not asked for; the measured figures
  in `GAME-DESIGN.md` §9–§12 were taken under the old Joker.
- Whether the bots are too weak for a person — to judge by playing (the user, 2026-11-20: the roster
  as is for now); `GAME-DESIGN.md` §13's rules and bot questions; store releases (`BUILD-PLAN.md` §7).
