# 018-bot-decide — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | `chooseOrForced`: forced — that index, regret best − forced, no draw; not forced — exactly `choose`'s index, regret and draws. `Bot.test.ts` unchanged | the rule alone |
| 2 Component (Node) | `everyLayer.matches.test.ts`: every decision of each profile in a duel against the Magister and against Timmy, Classic and Color, a few seeds, every field — equal to `data/everyLayer.ts`, written by the engine before the change. `riskZero` unchanged | a decision moved anywhere in the bot |
| 4 Acceptance (Playwright) | `replay.spec.ts`, `worker.spec.ts` unchanged | the same in Chromium and WebKit |

**Expected values.** The snapshot is the engine's own output before the change — a labelled
regression snapshot: it guards against change, it does not prove correctness (`DEV_APPROACH.md` §4).

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The snapshot.** `data/everyLayer.ts` written by the current engine; the test green; break-the-code on each branch the design names turns it red | the test, and each break red |
| 2 | **One choice rule.** `chooseOrForced` in `choose.ts`; `pick` and horizon 0 call it | layer 1; the snapshot equal |
| 3 | **The sequence.** `#decide` split into `#closeOut`, `#drawQuirk`, `#risk`, `#horizonZero`, `#lookAhead` and an `explain` of its inputs | the snapshot and `riskZero` equal; `Bot.test.ts` green |
| 4 | **Close.** `npm run verify` (the replay in both browsers); a short `sim dominance classic` as a further check: 0 dominated | the gate |

## Gate

`npm run verify` with the snapshot equal.

## Risks

- **The snapshot misses a branch**, so a change there passes. Break-the-code on each named branch
  before the refactor starts (step 1).
- **The draws' order moves** (a quirk's draw before or after another). The snapshot records the
  regret and quirk of every decision; a moved draw moves the next decisions.
