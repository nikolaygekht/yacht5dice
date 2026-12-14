# 029-mutation — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

Only tests: no source changes unless a finding is agreed with the user.

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit | the gaps in pure modules: `wire.ts`, `dominance.ts`, `Bot.ts`, the sim's arithmetic, `matchView.ts`, `rulesText.ts`, `settings.ts`, `navigation.ts` | the behaviour a mutant changed without a test noticing |
| 2 Component | the gaps that live in wiring: `MatchSession.ts`, `BotTurnPlayer.ts`, `scoreKeeper.ts`, `Answerer.ts`, `playDominance.ts`, `runDominance.ts` | a controller's use of its seams |
| 3 Fault injection | where a survivor is an error path: the wire's refusals, `replaceFile.ts` | an error path taken |
| 4 Acceptance | `npm run verify` | that nothing else moved |

**Expected values.** From the documents (`GAME-DESIGN.md` §6–§8, the D-entries the modules cite)
or an independent oracle — never the mutated code's own output.

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | The run recorded: [`SURVIVORS.md`](SURVIVORS.md), this design and plan | the files exist |
| 2 | `wire.test.ts`'s tables built inside the tests (the 64 errors), then `wire.ts`'s survivors | `wire.test.ts` green |
| 3 | The engine's bot: `dominance.ts`, `Bot.ts`, `Answerer.ts`, `BotTurnController.ts`, `expectation.ts`, `scoreNow.ts`; the match and the generator: `order.ts`, `TurnController.ts`, `rng.ts` | unit + integration green |
| 4 | The simulator: `playDominance.ts`, `runDominance.ts`, `dominance.ts`, `runCheck.ts`, `args.ts`, `stats.ts`, `replaceFile.ts`, the runners | unit + integration green |
| 5 | The app: `rulesText.ts`, `matchView.ts`, `MatchSession.ts`, `scoreKeeper.ts`, `BotTurnPlayer.ts`, `navigation.ts`, `settings.ts`, `WorkerDecider.ts`, `highScores.ts`, `results.ts` | unit + integration green |
| 6 | Re-run StrykerJS on the touched files, idle machine; each remaining survivor has its verdict in `SUMMARY.md` | the re-run's table |
| 7 | Close: `npm run verify`; `SUMMARY.md`, `claude/dev/README.md` | the gate |

## Gate

`npm run verify` green, and the touched files' re-run leaves only survivors with a recorded verdict.

## Risks

- **Freezing implementation into tests** to kill a mutant — the cheapest guard is the rule above:
  the expected value must come from a document or an oracle.
- **Time.** 409 open mutants; the pass is one pass (D-018). If a file's survivors need more than a
  test or two each, its remainder is recorded, not chased.
