# 029-mutation — state

## Steps

- [x] 1 — the run recorded (`SURVIVORS.md`), `DESIGN.md`, `PLAN.md`
- [x] 2 — `wire.ts`
- [x] 3 — the engine's bot, the match, the generator
- [x] 4 — the simulator
- [x] 5 — the app
- [x] 6 — re-run the touched files (`SUMMARY.md`'s table)
- [x] 7 — close: `SUMMARY.md`, `claude/dev/README.md`; `npm run verify`

## Verdicts

### `engine/src/bot/wire.ts` — 59.5% → 75.1%

- **artefact, 64 errors → killed:** `wire.test.ts`'s `it.each` tables were built when the file
  loaded; they are thunks now, built inside each test.
- **gaps, 6 → tests:** scores that are not a list; a written box of three items; an opponent's box
  written twice (only the Scorecard's refusal stands guard there); an opponent's full card accepted
  (the bot's last turn follows the person's); a score after the third roll accepted.
- **equivalent, 7:** `c.scores.length > boxes` (a longer list repeats a box, which the Scorecard
  refuses); Classic's Color Yacht bound (the Scorecard refuses the bonus in Classic); `e instanceof
  RuleViolation` → `true` (nothing else is thrown there but `WireError`); `quirk === undefined` →
  `false` (`{ quirk: undefined }` is the same decision); `a.kind === 'score'` → `true` (an unknown kind
  fails as an unknown box); `typeof data !== 'number'` in `integer` and `finite` (`Number.isInteger`
  and `Number.isFinite` refuse a non-number already).
- **cosmetic, 47:** the refusals' messages and `WireError`'s name.

### The engine's bot, the match, the generator

- **`Bot.ts`** — gaps → tests: a bot with `tableAwareness` 0 does not play for a miracle on a lost
  last turn (`tableEffect` 0); a hold's `bonusEffect` is 0; a quirk's dominated choice within layer
  1's window is kept (Mrs. Pemberton's Fours at T 4 — the exempt predicate and `#same` by box).
  Equivalent: `NONE` (a close-out scores; its aims are never asked); `rollsLeft >= 0` — see F1.
- **`Answerer.ts`** — artefact (only the volume test reached it) → `Answerer.test.ts`: a request
  answered as the profile's bot decides, Classic and Color, twice over the kept tables; a non-request
  refused. Equivalent: the tables' cache (`!tables` → `true`, the `set` dropped: built again, same).
- **`BotTurnController.ts`** — gap: a hold before the first roll refused as `notRolled` (a score was
  refused by `TurnController` anyway). Cosmetic: the violations' messages (their codes are tested).
- **`dominance.ts`** — gap: `undominated` had no test of its own → five (a hold dropped by any
  option, a score only by a hold, only a larger mean dominates, the window from the best undominated
  and the rest unjudged, an exempt option kept). Equivalent: the `EPS` bounds (`<` / `<=` at exactly
  `EPS`); the caches (`#outcomes`, `#low`, `#groups`); loop bounds one past the end of a typed array
  (reads `undefined`, writes dropped); `touched` duplicates (the second gets the zeroed scratch);
  `g > 0` (both tails are 1 at the last group); `#groupValues`' call (the groups are built first);
  duplicate groups (`values` pushed always: empty groups, filtered out). Not killed, accepted:
  `a.kind === 'certain'` → `false` (the certain side then reads as the empty hold's outcomes, and the
  tested cases agree by chance) — the verdicts it guards are tested directly above.
- **`expectation.ts`** — equivalent: `mask <= 32` (mask 32 keeps what 0 keeps: seen), the loop from
  one past the end, `u >= best.u` (an exact tie in U with a different μ needs λσ to cancel exactly).
- **`scoreNow.ts`** — equivalent: the two caches.
- **`order.ts`** — equivalent: the seat guard (`uniformBelow` refuses the same counts, `RangeError`
  too). Cosmetic: the message.
- **`TurnController.ts`, `rng.ts`** — cosmetic: messages.

**F1, withdrawn — the close-out skips the third roll** (`Bot.ts:75`, `rollsLeft > 0 ? closeOut :
undefined`). It looked like a departure from §8.7–8.8 (a guaranteed win scored without randomness):
after the third roll layer 1 would draw. It is not: the close-out acts only on the bot's last turn,
`turnsLeft === 1`, when one box is empty — after the third roll that box is the only legal one, and
`#pick` over one option is the same decision (the box, its value, regret 0, no alternatives). The
mutant `rollsLeft >= 0` is **equivalent**. Reported to the user as a finding, withdrawn the same day
before any change; no step 030.

### The simulator

- **`stats.ts`** — equivalent, all six: in a variance `(x − m)(x − m)` with one factor turned to
  `x + m` sums to the same — `Σ(x + m)(x − m) = Σx² − n·m² = Σ(x − m)²` when m is the sample mean.
- **`dominance.ts`** (the oracle) — gaps: `rerolled` read through a value that reads every die
  (Chance: 6 6 6 6 kept, 25 … 30); `judge` of an option not listed first, and of one not listed at
  all. Equivalent: the `sort` of the values (every value is compared, the order does not matter);
  the `EPS` bounds; the chosen option compared with itself (nothing dominates itself).
- **`playDominance.ts`** — gap: its only test checked the tallies' sums → `playDominance.test.ts`
  (two Classic duels: the runner plays them as it does, both bots' holds judged and none dominated —
  the measured fact of D-038; a horizon-0 bot not judged; no tables refused). Not covered, accepted:
  the Color faces (18 faces: millions of rerolls a hold, too slow for a test; `sim dominance color`
  runs it).
- **`runDominance.ts`** — gap → `runDominance.test.ts` over a fake runner: the Magister not played
  against himself, the duels asked, the five groupings, the counts, the interval, the points lost.
- **`runner.ts`** — covered by `playDominance.test.ts` (the duels asked, no more).
- **`args.ts`** — gap: `effect`'s `--batch` and `--cap`. Cosmetic: the messages.
- **`runCheck.ts`, `runDuels.ts`, `runReport.ts`, `runTables.ts`, `observe` flags, `replaceFile.ts`**
  — equivalent: `observe: true` (observations feed only the tables, not the verdicts); the strict
  bound's `>` / `>=` at exact equality; the top's map filled for all (read only for the top);
  `clears` → `true` (the loop's other two conditions bound it); `rmSync`'s `force` (the real file
  system's adapter; the logic is tested through a fake). Cosmetic: messages.

### The app

The full run's figures for the app were taken under load (a build, two deploys, Playwright): run
alone, `rulesText.ts`'s fifteen example mutants were killed (or timed out — detected).

- **`rulesText.ts`** — cosmetic: the Joker's example colours (shown in Color only, any colour fits).
- **`settings.ts`** — gaps: the box hints and the best-box hints stored as other than booleans.
  Equivalent: `typeof pace !== 'string'` (`includes` refuses a non-string).
- **`navigation.ts`** — gaps: each question's answer acts on its own screen only (Settings', the
  high scores', the new game's Cancel), Settings with no question open. Equivalent: `next`'s
  `kind !== 'newGame'` (only the new game has a `step`).
- **`scoreKeeper.ts`** — gaps: the outcome against the bot — lost, won, drawn — whoever sits where;
  counted at once when the match is already over; face to face tells no best. Equivalent: `row ===
  null && against !== null` (a Battle or a Duplicate always has a row); the person's seat and total
  always found.
- **`matchView.ts`** — gap: never a zero among the best boxes when fewer than three score. Equivalent:
  the guards of a bot's seat and of a missing seat (the line-up and the match agree by
  construction).
- **`MatchSession.ts`** — gaps: the bot's rolls recorded as rolls (the record reads back from
  storage whole); Play again in the bot's turn stops it and starts clean. Equivalent: the replay's
  writes recorded or not (the acts are set from the record right after); `#listeners.clear()` on
  close (the page drops a closed session); the guards of a hold before a roll (it throws either way).
- **`BotTurnPlayer.ts`** — gaps: a beat before each step from the first, the empty tray as it is, what
  it keeps shown before the roll it made; cancelled in each beat; D-034's ties in card order.
  Equivalent: `#skipping`'s first value (`play` sets it); `rolled`'s guard (a roll asked for always
  rolls).
- **`WorkerDecider.ts`** — equivalent: `#fail`'s `!port` and the pending map cleared (the handlers
  are detached on the first failure: it cannot run twice, and nothing reads the map after). Its 22
  timeouts of 37 are the worker's waits.
- **`highScores.ts`, `results.ts`** — equivalent: `typeof … === 'number'` (`Number.isSafeInteger`
  refuses a non-number).
