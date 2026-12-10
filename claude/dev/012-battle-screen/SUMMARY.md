# 012-battle-screen — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`, with `e2e/tests/battle.spec.ts`)  ·
**Commits:** the one commit named `012-battle-screen`
**Capability advanced:** `APP-MATCH` — status in `BUILD-PLAN.md` §4 updated to: Battle against one
bot on the match screen, the bot's turn shown, decided in the app's worker (012).

## What shipped

- **A Battle against one bot** on the match screen, opened by the address (`?opponent=margo`,
  with `?rules=` and `?seed=` as before; `?debug` for the bot's options): the person first (§7.2),
  then the bot's turn in the tray a beat at a time (about 0.7 s) — its roll, the dice it keeps, its
  next roll, the box it writes — with its move and what it aims at under the tray; Enter or the
  button skips to the end of its turn; nothing else acts meanwhile (D-028). The opponent's panel
  with its portrait, its column in the card with its fresh write marked, a line with its last turn;
  the Battle end with who won, both totals, by how much, a column a seat. The characters say
  nothing (D-035); the bot's options and quirk only with `?debug` (D-033). Without `opponent` the
  solo Free game of 010, unchanged.
- **`app/src`**: `match/lineUp.ts` (the mode and the seats, set up once; the roster's ids);
  `launch.ts` (`opponent`, `debug`); `match/matchView.ts` for N seats (`matchView(match, turn,
  setup, shown)`: seats with totals, turn and last write, a column a seat, the person's dice and open
  boxes only on their turn, the bot's turn as the session shows it); `match/botTurnView.ts` (a
  `Decision` as the screen shows it); `match/selection.ts` (on the bot's turn only skip);
  `match/MatchSession.ts` (plays every bot turn due: its question to a `Decider`, the answer and a
  beat of the `Pace` together, `skip`, `subscribe`, `idle`, a decision for a replaced match
  dropped, D-034's write when a decision is refused); `match/Pace.ts` (`timerPace`);
  `bot/WorkerDecider.ts` (`onFail`); `main.ts` (the worker started with the app, terminated on
  fail-over); the components `portraits/Portrait.svelte` (the seven portraits, generated from the
  sketch), `OpponentPanel`, `BotTurn`, and `ScoreCard`, `MatchEnd`, `MatchScreen`, `PlayerPanel`,
  `Die`, `App` changed; the strings (names, Battle, the bot's turn, the end).
- **Tests**: unit (`launch`, `lineUp`, `matchView` two seats, `botTurnView`, `selection` on the
  bot's turn, `Pace`, the strings); jsdom (`battleSession.test.ts`: a whole Battle against Margo
  gives her the engine's own card; the beats, skip, listeners; a decider that refuses, one that
  never answers, a decision after "Play again"; `BattleScreen.test.ts`: the screen beat by beat,
  Enter and the button, the phone's pane, debugging, the end, keys that must not act;
  `WorkerDecider`'s `onFail`); e2e `battle.spec.ts` — a Battle against Margo to its end in Classic
  and Color, Chromium and WebKit, both sizes, her first turn at the pace and the rest skipped, her
  card equal to the engine's in Node (`e2e/harness/battle.ts`), the app's own worker alive, no
  error. Test seams: `scriptedBattle`, `ManualPace` / `instantPace`, the `session` helper.
- **Sketches**: `BotTurn.dc.html`, `DeskBotTurn.dc.html` (Tweaks → debug); the canvas recreated in
  the user's new organization (https://claude.ai/artifact/9yvrQVzMJkgVjyLAz8JCn7, `CLAUDE.md`).
  **Decisions** D-032 (English only for now), D-033 (the bot's options for debugging), D-034 (a bot
  that cannot decide writes its dice in the box that scores most), D-035 (the characters silent for
  now), D-036 (the bots' risk keeps dominated holds: step 013 fixes it, the menus 014, the PWA 015).

## Deviations from the design

- What the session shows of a bot's turn is a value it passes to `matchView` (`Shown`), not read
  from the engine: the decision is shown before it is applied, and the write stays a beat after the
  turn has passed on. `BotShown` carries the dice's score options as decided.
- `main.ts` was wired in step 3, not 4; `MatchSession.idle()` was added for the tests.
- A hold takes two beats (the kept dice raised, then the roll), a write one, then a beat with the
  turn handed back; D-034's write is not shown as a move.
- `ScoreCard`'s cells carry `data-seat` for the e2e to read a column; on a phone the card's
  columns are 64 px (72 on full screen), solo too.

## What this step proved

- The app's own worker, bundled by Vite into its own chunk and loaded from the sub-path, decides
  for the screen in Chromium and WebKit exactly as the engine does in Node — the bot's whole card,
  with Margo reading the standings, so the person's moves reach her.
- The bot's turn plays at the pace and skips cleanly; while it plays the person can do nothing but
  skip, on either layout.
- A refused decision costs the bot one dumb move, never the match.
- Break-the-code checks redden the intended tests (the step's `STATE.md`).

## Found, not fixed here

- **The bots' risk keeps dominated holds** (D-036). The user saw Margo keep sixes on her last turn
  with only Fives open — most likely by design: her Yacht was 50, and a Yacht of any face earns +100.
  Looking for it turned up a real flaw: leading, her λ_eff drops to −0.4 and `μ + λσ` prefers
  keeping dice the target cannot use — fewer dice rolled, less spread, never more of the target (885
  of 8,611 holds kept more dice than with no standings). Step 013-bot-risk.

## Deferred

- The menus, Free game with several seats, Duplicate, P-4, Esc = Menu — 014 (D-036). The PWA — 015.
- The characters' lines, roll animation, sound — `POLISH` (D-035). Saving — `SAVE`.
- The older boards — `Game`, `DeskGame`, `End`, `DeskEnd` — still show the speech bubbles D-035 put
  off; the app shows none. To clean with the menus' sketches (014).
- Mutation testing of `wire.ts`, `WorkerDecider.ts`, `MatchSession.ts` — the next periodic run.

## For the next step

- **013-bot-risk** changes the engine's choice criterion (§8.4) and recalibrates (§10.3, D-020);
  this step's jsdom and e2e comparisons are against the engine itself, so they follow the new bot
  without change. The roster's parameters live in `GAME-DESIGN.md` §9.1 and `engine/src/bot/roster.ts`.
- **014** adds the menus over `lineUpFor` and `parseLaunch`; `Portrait.svelte` is ready for the
  opponent screens; `MatchSession` already plays N seats in turn order, a person at seat 0.
