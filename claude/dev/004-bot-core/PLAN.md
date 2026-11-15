# 004-bot-core — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

Engine tests only; `app` and `e2e` do not change. Unit tests in `engine/test/unit/bot/`, controller
tests in `engine/test/integration/bot/` (D-009).

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (`unit`, Node) | Profiles: resolution base + mode, ranges refused, the roster valid (§9.1). `startingTables` by hand. `V` with injected tables (B1). Outcomes (B2). `E_r` and the decision: hand-worked one-box positions, the Python oracle's positions, risk, horizon, impatience, tie-break (B3–B6). Naive hold — one case per row of the §8.5 table (B5). `viewFor` holds the dice, rolls used, the seat's own card and the turns left (B8, structurally) | Each part of the model, alone, against hand or oracle values |
| 2 Integration (`integration`, Node) | `BotTurnController` over whole matches: every roster profile solo and in Battle, Classic, and Timmy in Color, with real dice — no `RuleViolation`, cards complete, every score from `legalBoxes` (B7). Duplicate: the bot's steps identical whatever the person does (B8). Replay from one seed (B9). The Magister beats Timmy on average over 50 seeds; horizon 2 against 1 and decision time measured, not asserted (B10) | That the bot plays whole matches through the real controllers, legally and reproducibly |
| 3 Fault injection | `step` when a person is on turn (`notBot`), after the end (`matchOver`); a `Bot` with a parameter out of range or a horizon this step cannot evaluate (Color > 0) | What no correct caller does |
| 4 Acceptance | None this step — no interface. `test:e2e` stays green | — |

**Expected values.**
- `V`, outcome counts and probabilities, the one-box `E_r`, the naive-hold rows — by hand from
  `GAME-DESIGN.md` §8.3–8.5, the arithmetic in the test.
- Richer `E_r` positions — from `engine/test/unit/bot/expectation_oracle.py`, written from
  `GAME-DESIGN.md` §8.4 and the scoring of §4: it enumerates **ordered** outcomes (6^k) where the
  engine enumerates multisets, so a wrong multiset probability cannot agree with it.
- `startingTables` — from the formulas in `DESIGN.md`.

## Steps

Each sub-step starts from a failing test and ends with `typecheck`, `lint` and the fast tests green.

| # | Step | Verify by |
|---|---|---|
| 1 | **Seeing.** `result/CardView.ts`, scoring takes it; `bot/profile.ts`, `bot/roster.ts`, `bot/tables.ts` (`startingTables`), `bot/BotView.ts` | profile, roster, tables, view unit tests green; step 002–003 tests still green |
| 2 | **Value.** `bot/value.ts` | B1 green |
| 3 | **Search.** `bot/outcomes.ts`; the Python oracle; `bot/expectation.ts` | B2, B3, B4 green |
| 4 | **Deciding.** `bot/naiveHold.ts`, `bot/Decision.ts`, `bot/Bot.ts` | B5, B6 green; Bot refusals green |
| 5 | **Playing.** `bot/BotTurnController.ts`; rule code `notBot`; engine exports; measure decision time and match time | B7–B10 green; times in `STATE.md` |
| 6 | **Mutation, breaks, close.** `bot/*.ts` under StrykerJS; the breaks of `DESIGN.md` §Acceptance; `SUMMARY.md`, `BUILD-PLAN.md` §4, `claude/dev/README.md`, root `STATE.md` | survivors killed or explained; every break reddens its tests; `npm run verify` green |

## Gate

```
npm run verify
```

exits 0, with every test of `DESIGN.md` §Acceptance among those it runs.

## Risks

| Risk | Cheapest early exposure |
|---|---|
| A horizon-2 decision is slower than the 100 ms budget even in Classic, or whole-match tests make `verify` slow | Time one decision in sub-step 3, before the bot plays; if B7/B10 at full size take more than a few seconds, `verify` runs fewer matches and the full count waits for the simulator (006) |
| Floating-point sums differ when the outcome order changes, so equal options compare unequal | Outcomes in one fixed order; ties broken by a stated rule, never by array position by accident |
| With the rough tables the bot plays strangely in some position, and it is unclear whether the model or the table is at fault | `V` and `E_r` are tested with injected tables; the starting tables only in their own unit test and in B10's averages |
| A rule the documents do not settle turns up (which face to keep for Three of a Kind on a tie, …) | Settle it in `GAME-DESIGN.md` first, then test it |
