# 029-mutation — summary

**Outcome:** completed  ·  **Gate:** `npm run verify` (see `STATE.md`) and the touched files' re-run
·  **Commits:** this step's
**Capability advanced:** none — an audit.

## What shipped

The periodic mutation run (D-018), the first since 009, taking in the app's logic (D-054): StrykerJS
over 60 files, 90.99% (3,745 killed, 141 timed out, 360 survived, 25 without coverage, 66 errors).
In scope, 409 open mutants in the 31 files changed since 009 or newly taken in
([`SURVIVORS.md`](SURVIVORS.md)); each has its verdict in [`STATE.md`](STATE.md).

Tests only, no source change:

- **Engine** — `wire.test.ts`'s tables built inside the tests (64 errors → killed) and six wire
  gaps; `Answerer.test.ts` (it was reached only by a volume test); `undominated` tested on its own
  (six cases); in `Bot.test.ts` the standings ignored at `tableAwareness` 0, a hold's bonus effect,
  a quirk's dominated choice kept; a hold before the first roll refused.
- **Simulator** — `playDominance.test.ts`, `runDominance.test.ts` (a fake runner), the oracle's
  `rerolled` and `judge` cases, `effect`'s flags.
- **App** — the outcome against the bot (lost, won, drawn, whoever sits where); each question's
  answer on its own screen; never a zero among the best boxes; the bot's rolls recorded as rolls and
  read back from storage; Play again in the bot's turn; the bot's beats and cancelling in each;
  D-034's ties in card order; the hints stored as other than booleans.

The re-run over the 17 touched files (8 min 39 s), then `dominance.ts` once more:

| File | Full run | Re-run |
|---|---|---|
| `engine/src/bot/wire.ts` | 59.5 | 75.1 |
| `engine/src/bot/dominance.ts` | 80.0 | 87.4 |
| `engine/src/bot/Bot.ts` | 95.5 | 97.2 |
| `engine/src/bot/Answerer.ts` | 0 | 66.7 |
| `sim/src/playDominance.ts` | 44.4 | 67.6 |
| `sim/src/runDominance.ts` | 42.1 | 100 |
| `app/src/save/scoreKeeper.ts` | 81.8 | 93.9 |
| `app/src/match/BotTurnPlayer.ts` | 85.7 | 97.1 |
| `app/src/match/MatchSession.ts` | 85.6 | 90.0 |
| `app/src/navigation.ts` | 97.4 | 99.6 |

## Deviations from the design

- **The full run's app figures were taken under load** — a build, two deploys and a Playwright check
  shared the machine. `rulesText.ts`'s example mutants survived there, were killed (or timed out) run
  alone, and survived again in the re-run: they change the example dice's colours, which no rule
  reads — recorded cosmetic.
- **A finding raised and withdrawn (F1)**: the close-out after the third roll looked skipped against
  §8.7; on the last turn one box is empty, so there is nothing to choose — equivalent. No step 030.

## What this step proved

- Every open mutant in scope has a verdict: killed by a test that states a documented behaviour,
  equivalent with its reason, or cosmetic (a message, an example's colour).
- No survivor showed wrong code.

## Deferred

- `playDominance.ts`'s report classification (which holds are judged, by whom, λ's sign, the
  multiset keys) and its Color faces: an independent check would replay the duel as the code does,
  or take minutes a hold in Color; `sim dominance` runs them, read by a person.
- The next periodic run: after the next steps that change logic (D-018).

## For the next step

`npm run mutation` now runs the app's tests in jsdom too; its cleanup comes from
`app/test/support/cleanup.ts` (D-054).
