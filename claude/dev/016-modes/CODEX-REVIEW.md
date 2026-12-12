# Codex code review

12 December 2026 · Base `6be40c6` · Working tree including the uncommitted 016 changes and new files

**Maintainability verdict.** The engine separates rules from I/O well. The main cost of change is in three places where one decision has several owners. The app reconstructs the outcome of a turn after the engine has applied it. Setup, navigation and CSS each decide which screen a mode needs. The simulator repeats scoring constants from the engine. These are the first boundaries I would simplify.

**Before closing 016**, fix the [two phone issues](#2-long-names-push-scores-off-the-phone). **Before the next calibration**, guard the [table writer](#1-empty-runs-can-overwrite-measured-tables). It can replace measured data with initial estimates after zero matches and report success.

## Maintainability and SOLID

I used the project's [ECB and SOLID rules](../../../claude/DEV_APPROACH.md#3-design-rules--ecb-and-solid). The practical test is whether a change to one rule requires synchronized edits in unrelated modules. The recommendations below are ordered by the value of simplifying each boundary. They are separate from the nine reproduced findings.

### A. Let the engine return the result of a turn

**High priority · Single responsibility and dependency inversion.** [TurnController.finish](../../../engine/src/match/TurnController.ts#L43) commits a score, advances the match and returns void. [MatchSession](../../../app/src/match/MatchSession.ts#L109) therefore saves the seat before the call, reads back the score afterward, and substitutes zero when the lookup fails. Zero is also a legal score. The bot path [repeats the lookup](../../../app/src/match/MatchSession.ts#L199) and maintains a parallel roll counter. [Finding 8](#8-the-heading-advances-before-the-bot-finishes) shows the consequence of mixing the displayed turn with the next engine position.

1. Return a small immutable result containing round, seat, box and score from a successful finish. Pass it through the scored branch of [BotStep](../../../engine/src/bot/BotTurnController.ts). Use the same result for a human write, a normal bot write and the fallback.
2. Keep match ownership, command dispatch, restart, close and subscriptions in `MatchSession`. Move the asynchronous sequence of [decide, wait, show and skip](../../../app/src/match/MatchSession.ts#L153) into one small bot-turn controller with the existing `Pace` and `Decider` interfaces. Give it the current turn and a callback for presenting a step. Keep cancellation with the sequence that owns the waits.
3. Test a legal zero, a refused score, a skipped turn, exit during a pending answer, and the last displayed round. Preserve the existing late-answer tests from [015](../../../claude/dev/015-menus/SUMMARY.md).

Start with the result object. It removes duplicate bookkeeping even if the controller extraction waits.

### B. Separate editable menu choices from a playable match

**High priority · Open/closed principle and valid states.** [Setup](../../../app/src/menu/setup.ts#L14) deliberately retains names and opponent choices when the user switches modes. That is useful in a form. The [LineUp](../../../app/src/match/lineUp.ts#L26) passed into a live match still permits any array of people and bots. For example, it accepts a bot-only Free game that the engine can simulate, while [firstPerson](../../../app/src/match/matchView.ts#L186) requires a human. The engine's broader contract is deliberate in [016](../../../claude/dev/016-modes/STATE.md).

- Keep the form state flexible. Have [lineUpOf](../../../app/src/menu/setup.ts#L48) produce only the three supported shapes in the app. Use tuples for one person, two named people, or a person followed by a bot. Keep the engine's simulator support intact.
- Remove the second factory [lineUpFor](../../../app/src/match/lineUp.ts#L32) from production code. Its current callers are tests. Build their fixtures through the same conversion as the menu, with independent assertions on expected seats.
- Have the menu expose one derived value for the visible step. CSS can hide the inactive panel using that value. Today [navigation](../../../app/src/navigation.ts#L52) knows Duplicate needs an opponent while the CSS still lists Battle alone. This caused [finding 3](#3-duplicate-shows-the-opponent-picker-twice).
- Remove the type-only dependency from [strings](../../../app/src/strings/index.ts#L3) back to [setup](../../../app/src/menu/setup.ts#L7) by accepting `ModeName` directly. `MenuMode` is already an alias. There is no runtime import cycle here.

### C. Keep rules in the engine and presentation in Svelte

**Medium priority · Single source of truth.** [profileStats](../../../sim/src/stats.ts#L42) counts Yachts using literal values 50 and 100 despite receiving [RulesConfig](../../../engine/src/rules/config.ts#L6). Both shipped rule sets happen to agree. With a test configuration scoring 60 for Yacht and 80 per bonus, a card containing one Yacht and one bonus yielded **0.8 instead of 2**. Use `rules.points.yacht` and `rules.yachtBonus`, or carry the actual bonus count in the simulation result. Keep the alternate-points case as a regression test.

[MatchEnd.svelte](../../../app/src/match/MatchEnd.svelte#L12) decides the winner from the first two totals while the engine already provides [standings](../../../engine/src/match/standings.ts). The two-player result is correct today. Project a small solo, draw or win result with winner seat and margin in [matchView](../../../app/src/match/matchView.ts#L116). Leave localized wording, singular/plural and typography in Svelte. Test ties and both winning seats without mounting a component.

### D. Simplify the bot's decision pipeline without changing the model

**Medium priority · Single responsibility.** [Bot.#decide](../../../engine/src/bot/Bot.ts#L62) spans 105 lines. Its nested functions capture mutable risk, forced action and quirk state. The forced choice and regret calculation appears in both [the general picker](../../../engine/src/bot/Bot.ts#L93) and [horizon zero](../../../engine/src/bot/Bot.ts#L139). A change to the choice policy needs review in both places.

First extract a pure helper for selecting a forced or sampled option and computing regret, reusing [choose](../../../engine/src/bot/choose.ts). Then separate the horizon-zero target rule from the [look-ahead candidate calculation](../../../engine/src/bot/Bot.ts#L149). Keep the ordering of close-out, quirk draws, risk adjustment and final choice visible in one place. Retain stable tie order and the exact random draw count. Check full decisions against fixed replays in Node, Chromium and WebKit. The [013 dominance oracle](../../../claude/dev/013-bot-risk/SUMMARY.md) should remain independent.

### E. Narrow the simulator interfaces

**Low effort · Interface segregation.** [MatchRunner](../../../sim/src/runner.ts#L9) requires both solo play and duels. [runTables](../../../sim/src/runTables.ts#L62) only calls `run`. [runDuels](../../../sim/src/runDuels.ts#L24) only calls `duels`. The [scripted duel test](../../../sim/test/integration/duels.test.ts) supplies a dummy solo method that rejects every call. Use `Pick<MatchRunner, 'run'>` and `Pick<MatchRunner, 'duels'>` at those two boundaries. Keep the combined interface for consumers of both operations.

**What to keep.** The existing [ModeRules](../../../engine/src/match/modes.ts), [CardView](../../../engine/src/result/CardView.ts), [Decider](../../../app/src/bot/Decider.ts) and [Pace](../../../app/src/match/Pace.ts) give small, useful boundaries. The [selection reducer](../../../app/src/match/selection.ts#L51) is 85 lines, but all branches answer one question about the next input. Keep it together while that remains true. Pure helpers suffice for stateless policies. Reserve new classes for state with a clear lifetime.

## Performance

**Prioritize simulator memory.** [playMatch](../../../sim/src/playMatch.ts#L49) always builds table observations. [The worker](../../../sim/src/worker.ts#L13) sends them back even for reports and calibration. [runCheck](../../../sim/src/runCheck.ts#L74) retains every profile's results although the paired comparison later needs only the top profile's grand totals.

For one measured Color match (Magister, run seed 2026, index 0, clock fixed at zero), Node's `v8.serialize` produced **6,171 bytes** for the full result and **238 bytes** after removing observations. These are serialized sample sizes. Actual worker traffic and peak heap use may differ. A Color match contributes 136 reserve records alone. Collect observations only for table generation. Keep compact totals for the paired test. Compare peak heap and elapsed time on fixed jobs, with identical verdicts and table output across thread counts.

**Remove an unused projection.** [MatchSession.run](../../../app/src/match/MatchSession.ts#L141) notifies subscribers and returns a freshly built view. [App](../../../app/src/App.svelte#L41) ignores that return value and reads the view on notification. A Node probe with one subscriber reading the view counted 26 card copies on the first Classic roll and 34 in Color, exactly two per open box. Prefer a void command method with one view read per change. The projection took roughly 10–13 µs per read in this probe, so a cache would add complexity for little measured benefit.

**Bot timings.** Local Node 22.22.3, Magister solo, shipped tables, one warm-up game at seed 0 then seeds 1–5. Times cover `BotTurnController.step` for decisions, excluding first rolls. These samples exclude browser rendering, worker messaging and mobile devices.

| Rules | Decisions | Median | p95 |
| --- | ---: | ---: | ---: |
| Classic | 183 | 0.29 ms | 0.70 ms |
| Color | 241 | 2.23 ms | 9.53 ms |

There is no indication here to trade away the exact search. Keep the [011 device benchmark](../../../claude/dev/011-bot-worker/SUMMARY.md) for changes to the decision loop.

## Security and data integrity

The review covered local source and built-app behavior. I did not audit deployment headers, external dependencies or a production service.

- **Input boundaries.** [Launch parameters](../../../app/src/launch.ts#L33) constrain seeds and opponent IDs. Player names are rendered as Svelte text in the reviewed components. I found no raw HTML rendering of those names. Preserve text rendering and add a test that a name containing markup appears literally.
- **Worker data.** [decodeCard](../../../engine/src/bot/wire.ts#L135) accepts bonus counts with an infinite upper bound and restores them by repetition. Bound counts by the number of filled boxes, reject Color bonuses in Classic and validate score ranges before reconstruction. The current page builds these messages from its own engine. I found no external input path for arbitrary bonus counts. This is a defensive improvement for corrupted messages. [Finding 4](#4-an-invalid-alternative-bypasses-worker-recovery) covers the observed reply-handling failure.
- **File integrity.** The CLI selects a fixed output file by validated mode. The practical risk is publishing a bad run over good data. After validating the run, write and verify a temporary sibling file before replacing the current table. Test that a simulated write failure leaves the prior file readable.

## Reproduced findings

| Priority | Finding | Area |
| --- | --- | --- |
| High | [1. Empty runs can overwrite measured tables](#1-empty-runs-can-overwrite-measured-tables) | Simulator |
| Medium | [2. Long names push scores off the phone](#2-long-names-push-scores-off-the-phone) | 016 |
| Medium | [3. Duplicate shows the opponent picker twice](#3-duplicate-shows-the-opponent-picker-twice) | 016 |
| Medium | [4. An invalid alternative bypasses worker recovery](#4-an-invalid-alternative-bypasses-worker-recovery) | Worker and app |
| Medium | [5. Enter can roll while Menu has focus](#5-enter-can-roll-while-menu-has-focus) | Keyboard |
| Medium | [6. A single observation ends the run](#6-a-single-observation-ends-the-run) | Simulator |
| Medium | [7. Zero workers produces a successful empty run](#7-zero-workers-produces-a-successful-empty-run) | Simulator |
| Low | [8. The heading advances before the bot finishes](#8-the-heading-advances-before-the-bot-finishes) | Match screen |
| Low | [9. An oversized seat count never returns](#9-an-oversized-seat-count-never-returns) | 016 public engine API |

## 1. Empty runs can overwrite measured tables

[Argument validation](../../../sim/src/args.ts#L157) · [Iteration result](../../../sim/src/runTables.ts#L79) · [File write](../../../sim/src/cli.ts#L26)

For `tables classic`, either `--cap 0` or `--batch 0` requests an empty range. No cells have observations, so the list of unmet targets is empty. The estimator uses only its priors. The CLI writes this result to `engine/src/bot/data/classic.ts`. Color uses the same path through the code.

**Evidence.** I passed `--cap 0` through the real parser, ran `runTables` with an empty runner and generated the module text in memory. Both iterations reported `0 matches, mean NaN`. The module claimed that every often-visited cell reached its target. I did not invoke the file writer.

**Fix and test.** Require positive batch sizes and caps. Also fail before writing when a run produces no observations or a non-finite mean. Test both flags and a runner that unexpectedly returns no matches. Assert that the destination remains byte-for-byte unchanged. This protects the measured tables described in [006](../../../claude/dev/006-sim/SUMMARY.md).

## 2. Long names push scores off the phone

[Player panel](../../../app/src/match/PlayerPanel.svelte#L63) · [Two-column layout](../../../app/src/match/MatchScreen.svelte#L286) · [Name limit](../../../app/src/menu/setup.ts#L24)

At 390 × 844, choose Free game → Face to face. Enter `WWWWWWWWWWWWWWWW` and `MMWWMMWWMMWWMMWW`, then start. Both names are within the 16-character limit. In the observed draws, the page widened to **490 px in Chromium** and **478 px in WebKit**. The first name crossed into the other panel and the second score was outside the viewport even at zero points.

The name column keeps its intrinsic minimum width. Let it shrink with `min-width: 0`, wrap long names or truncate them with the full name accessible, and reserve space for the score. Extend [the face-to-face test](../../../e2e/tests/modes.spec.ts#L71) with maximum-length names. Assert that the page fits and each score stays inside its own panel in either starting order.

## 3. Duplicate shows the opponent picker twice

[Phone CSS](../../../app/src/menu/NewGame.svelte#L472) · [Start button](../../../app/src/menu/NewGame.svelte#L171) · [Acceptance path](../../../e2e/tests/modes.spec.ts#L42)

In Chromium and WebKit at 390 × 844, select Duplicate. The first step already contains a 378 px opponent panel. Choose opponent opens the same panel again, now with **Start battle →**. The match itself uses Duplicate. The CSS hides the panel only for `battle`, while the button uses the Battle label for both bot modes.

Use the same `againstBot` condition for layout and navigation. Use a neutral Start label or the selected mode's name. Keep the seeded replay test and add a short browser test through the menu as specified in the [016 plan](../../../claude/dev/016-modes/PLAN.md). Check visibility before and after Next, the label, Back, and the mode after starting. The [016 state](../../../claude/dev/016-modes/STATE.md) explains why the replay opens a URL directly.

## 4. An invalid alternative bypasses worker recovery

[Reply validation](../../../engine/src/bot/wire.ts#L152) · [Fallback](../../../app/src/bot/WorkerDecider.ts#L64) · [Move rendering](../../../app/src/match/botTurnView.ts#L58)

The decoder checks legality for the chosen action. For alternatives it checks only the action's shape and whether the box belongs to the rules. The view converts every alternative to a move even with debug disabled. An already filled box then throws during view construction, after the worker reply has been accepted.

**Fault injection.** In a Classic Battle with Margo, seed 123, I scored the first available box after one roll each turn. Margo wrote Twos in round one. I added a score in Twos as an alternative to her valid round-two reply. `decodeDecision` accepted it, then `botTurnView` threw `the decision scores in twos, which these dice were not scored for`. The normal bot did not generate this invalid reply.

Use one legality check for the chosen action and all alternatives, including holds after roll three. Inject this reply through a fake worker port and assert that the local decider completes the turn under D-030. See [011](../../../claude/dev/011-bot-worker/SUMMARY.md).

## 5. Enter can roll while Menu has focus

[Window key handler](../../../app/src/App.svelte#L69) · [Dice actions](../../../app/src/match/selection.ts#L120) · [Keyboard decision D-026](../../../claude/DECISIONS.md#L468)

In both browsers, focusing the Menu button at the start of a match and pressing Enter produced five dice and left the dialog closed. The window handler cancels native activation and dispatches the current game action. A keyboard user can spend a roll while trying to leave. D-026 deliberately keeps Tab navigation available.

Give keyboard-focused controls their native activation while preserving the documented game shortcuts when playing on the board. Account for focus left by pointer clicks. Test Tab → Menu → Enter before the first roll and after selecting a box. Verify that the dialog opens and the dice and card remain unchanged. Retain the keyboard-only playthrough.

## 6. A single observation ends the run

[Variance](../../../sim/src/stats.ts#L66) · [Duel stopping condition](../../../sim/src/runDuels.ts#L32) · [Solo stopping condition](../../../sim/src/runReport.ts#L53)

`node --import tsx sim/src/cli.ts effect classic --batch 1 --cap 100 --workers 1` stopped after one duel with `100.0% ± NaN%` and printed `(cap)`. The sample variance divides by zero at one observation. Comparing the resulting NaN with the requested precision returns false. The solo calculation has the same issue at [line 30](../../../sim/src/stats.ts#L30).

Treat uncertainty as infinite below two observations, as [Tally](../../../sim/src/tally.ts) already does. Reject caps too small to estimate variance or report insufficient data. Test one-item batches in both loops and require the second batch to run when the cap permits.

## 7. Zero workers produces a successful empty run

[Argument validation](../../../sim/src/args.ts#L157) · [Worker creation](../../../sim/src/pool.ts#L32) · [Dispatch](../../../sim/src/pool.ts#L75)

`node --import tsx sim/src/cli.ts effect classic --workers 0` printed `effect classic: 0 workers` and exited with code 0 without a result. No worker can service the queued promise, and the pending promise alone does not keep Node alive. Automation can mistake this for a successful check.

Require a positive integer at both the CLI and pool constructor. Keep zero valid for the seed. Test the CLI exit status and the constructor directly.

## 8. The heading advances before the bot finishes

[Bot score and final beat](../../../app/src/match/MatchSession.ts#L199) · [Displayed round](../../../app/src/match/matchView.ts#L160) · [Heading](../../../app/src/match/MatchScreen.svelte#L47)

In the seed-123 Battle above, the view showed round 2 while displaying Margo's round-one score of 6 in Twos. Applying the score advances the engine immediately. The screen keeps the bot's previous move for one more beat, normally 700 ms. The heading reads the engine's new round during that interval.

Capture the round alongside the displayed bot seat. With a controlled pace, check the heading during the scoring beat and after control returns to the person. Include the last round, when the engine has no current seat.

## 9. An oversized seat count never returns

[First-seat draw](../../../engine/src/match/order.ts#L7) · [Rejection sampling](../../../engine/src/random/rng.ts#L75) · [Public exports](../../../engine/src/index.ts#L19)

`firstSeat(123, 4294967297)` passes the positive-integer guard. For any bound above 2³², the acceptance limit is zero. No unsigned draw can satisfy `r < 0`. I ran the call in an isolated worker and terminated it after a normal two-seat control returned. The current UI only draws for two seats.

Check that the public sampler receives an integer from 1 through 2³² before entering the loop. Test zero, fractional values, 2³² and 2³² + 1, including a check that invalid input fails before drawing.

## Scope and verification

I reviewed the working tree against the [development summaries](../../../claude/dev/README.md), [game design](../../../claude/GAME-DESIGN.md), [decisions](../../../claude/DECISIONS.md) and the [016 design](../../../claude/dev/016-modes/DESIGN.md), plan and state. Step 016 is still awaiting manual acceptance and has no summary yet. The review focused on the app, engine, bot boundary, simulator and tests. It excludes the archive, artwork and a fresh statistical calibration of the roster.

| Check | Result |
| --- | --- |
| TypeScript, Svelte checks, ESLint, production build | Passed |
| Vitest | 629 unit and 233 integration tests passed |
| Playwright against the production build | 72 passed, 20 skipped by design across Chromium and WebKit |
| Additional checks | Browser layout and keyboard probes, simulator CLI and in-memory runs, worker reply injection, bounded engine probe |

The initial `npm run verify` reached Playwright but the sandbox could not access the installed browsers. I reran the browser suite with access to those binaries, four workers and a temporary copy of the configuration using port 6186 because 6173 was occupied. The temporary configuration was removed. The phone checks used desktop browser engines with a phone-sized viewport. No source, test or calibration files were changed.
