# 012-battle-screen — state

Live during phase 6 only. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and
decisions to [`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** — (closed; `SUMMARY.md`)

## Done so far

- [x] step 1 — the bot's turn sketched, the canvas republished, reviewed (D-033–D-035)
- [x] step 2 — what the screen means, for two seats: `launch` (`opponent`, `debug`), `lineUp`,
  `matchView` for N seats with what the session shows, `botTurnView`, `selection` on the bot's turn,
  the names and modes in the strings; unit 546, integration 186 green
- [x] step 3 — the session plays the bot: `MatchSession` over the line-up with a `Decider` and a
  `Pace`, a beat a step, `skip`, `subscribe`, `idle`, the match tag, D-034's write; `timerPace`;
  `WorkerDecider`'s `onFail`; `main.ts` wired (the worker at start, terminated on fail-over). A
  whole Battle against Margo in jsdom gives her the card the engine gives her directly. Unit 547,
  integration 195 green
- [x] step 4 — the screen: `Portrait` (from the sketch, generated), `OpponentPanel`, `BotTurn`, the
  card's column a seat with the bot's fresh write marked, the Battle end, `PlayerPanel`'s turn,
  `App` on `subscribe`; integration 204 green, the build bundles the worker as its own chunk.
  Checked by eye at 1440 wide in Chrome (a Color Battle against Lenny, `?debug`); the phone width by
  e2e (step 5) and by Playwright screenshots at 390×844 (a hold with `?debug`, a write, the end —
  all fit); the user played it by hand — and saw Margo keep sixes (D-036)
- [x] step 5 — acceptance: `e2e/tests/battle.spec.ts` with its Node reference
  (`e2e/harness/battle.ts`); the break-the-code checks below; `npm run verify` green (unit 547,
  integration 204, e2e 38 + 10 skipped by design)

## Measurements

- Step 2, unit coverage (lines): `lineUp` 100, `matchView` 100, `selection` 100, `botTurnView` 100,
  `launch` 100. Branches left: the throws for states the line-up cannot make (`profileOf` of an id
  not in the roster, `opponentAt` of a person's seat, a match with no seat).
- Step 3, integration coverage (lines): `MatchSession` 99, `WorkerDecider` 100; `Pace` 100 (unit).
- Break-the-code (each file copied aside, restored, checked by `md5sum`):
  - the bot's mood seed taken from the person's seat — the jsdom whole Battle and the e2e card
    comparison go red (the e2e at its `toEqual` of Margo's card), nothing else;
  - Space holds a die during the bot's turn — the unit selection test goes red. The jsdom key test
    (keys pressed after the bot's first roll) stays green: the leaked hold lands on the bot's die,
    but the bot's next `apply` sets every die's hold by its own decision, and the screen shows the
    session's snapshot — harmless and invisible, so layer 1 is where it is caught;
  - the pace always skipped — the seven tests that step a bot's turn beat by beat go red;
  - the person's dice and open boxes shown on the bot's turn — the unit `matchView` test goes red.
- Mutation testing not run: periodic (D-018); `wire.ts`, `WorkerDecider.ts` and now `MatchSession.ts`
  wait for the next run.

## Notes for the next session

- The canvas lives in a new artifact (https://claude.ai/artifact/9yvrQVzMJkgVjyLAz8JCn7): the old one
  belonged to an organization that no longer exists. Every sketch was republished there from
  `claude/sketches/` on 2026-12-10; D-033 republished as version `1796925662-429a`.
- Settled in review: the alternatives and their values are debugging only, `?debug` (D-033).
- Settled: a decider that rejects — the bot writes the dice in the box that scores most (D-034).
- Settled: no lines at all for now; a quirk only with `?debug` (D-035).

## Deviations from the plan

- `matchView(match, turn, setup, shown)`: what the session shows (`Shown`: the bot's turn as
  `BotShown`, each seat's last write) is a value the session passes, not read from the engine — the
  decision shown before it is applied, and the write beat after the turn has passed on, are the
  session's state. `BotShown` carries the score options of the dice as decided, so a score shown
  after its write still has its points. `DESIGN.md` updated.
- `selection` gains the input and the command `skip`; the strings gain `opponentName` and `modeName`.
- `main.ts` was wired in step 3, not 4: the session's new setup (a `Decider`, a `Pace`) would not
  compile without it, and the wiring is a dozen lines.
- `MatchSession.idle()`: the bots' turns being played, as a promise — the tests' way to wait; the
  screen subscribes instead.
- A hold shows two beats — the dice it keeps raised, then its roll — and a write one beat with the
  card written; then one beat with the turn handed back. D-034's write is not shown as a move: the
  bot's dice stay a beat, then the turn is handed back with its last write.

## Blockers
