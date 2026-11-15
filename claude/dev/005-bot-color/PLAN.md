# 005-bot-color — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

Engine tests only; `app` and `e2e` do not change. Unit tests in `engine/test/unit/bot/`, controller
tests in `engine/test/integration/bot/` (D-009).

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (`unit`, Node) | The dice space, both modes (C1). `scoreNow` against the direct `max V` on every Color multiset (C2). The search: Color by hand and against the oracle, colour-blind against Classic (C3); 004's `E_r`, risk, horizon, impatience and tie-break tests unchanged (C4). `Bot` decides in Color at horizons 1 and 2 | Each part alone: the space's bookkeeping, the factorized `E_0`, the recursion's arithmetic |
| 2 Integration (`integration`, Node) | `BotTurnController`: every roster profile at its Color horizon, whole Color matches solo and in Battle (C5); Duplicate in Color — the bot's steps identical whatever the person does; a Color match replays from its seed; times measured (C6) | That the Color search plays whole matches through the real controllers, legally and reproducibly |
| 3 Fault injection | The 004 refusals stand (`notBot`, `matchOver`, parameters out of range, a view under other rules); the "horizon > 0 in Color" refusal is removed, its test turned into "decides" | What no correct caller does |
| 4 Acceptance | None this step — no interface. `test:e2e` stays green | — |

**Expected values.**
- C1 sizes — C(n + k − 1, k), by hand; sub-multiset counts — Π(cᵢ + 1).
- C2 — the direct `max V` over `legalBoxes` (004's ranking, tested in 004): the comparison is
  between two computations, the direct one the authority.
- C3 by hand — the arithmetic in the test (`DESIGN.md` §Acceptance). C3 oracle —
  `expectation_oracle.py`, extended for Color from `GAME-DESIGN.md` §5 and §8.4: `E_1` by
  **ordered** outcomes (18^k sequences), `E_2` by multisets with multinomial probabilities — both
  independent of the one-die-at-a-time recursion. `E_2` only for holds that reroll up to two dice:
  beyond that the oracle is too slow in Python.
- C3 colour-blind and C4 — 004's values, already proved by hand and by the oracle.

## Steps

Each sub-step starts from a failing test and ends with `typecheck`, `lint` and the fast tests green.

| # | Step | Verify by |
|---|---|---|
| 1 | **Space.** `bot/diceSpace.ts` — symbols, indexes, adding, sub-multisets, a roll's held dice; measure the Color build | C1 green; build time in `STATE.md` |
| 2 | **Search on the space, Classic.** `expectation.ts` rewritten over a space and an `E_0` table; `Bot` builds the table directly for Classic; `outcomes.ts` and its tests removed | C4: every 004 test green unchanged except the search's call; Classic decision time not worse |
| 3 | **Score now.** `bot/scoreNow.ts`, the factorized table; `Bot` uses it | C2 green on every Color multiset |
| 4 | **Color.** The Python oracle extended; `Bot` lifts the Color refusal | C3 green; `Bot` decides in Color; one Color decision timed |
| 5 | **Playing Color.** Whole Color matches for the roster, Duplicate, replay; time measured | C5 green; C6 in `STATE.md` |
| 6 | **Mutation, breaks, close.** `bot/*.ts` under StrykerJS; the four breaks; `SUMMARY.md`, `BUILD-PLAN.md` §4, `claude/dev/README.md`, root `STATE.md` | survivors killed or explained; every break reddens its tests; `npm run verify` green |

## Gate

```
npm run verify
```

exits 0, with every test of `DESIGN.md` §Acceptance among those it runs.

## Risks

| Risk | Cheapest early exposure |
|---|---|
| The Color space takes too long or too much memory to build (the spike: 330 ms with string keys) | Build it with number keys in sub-step 1 and time it; it is built once per session, and the worker (`APP-MATCH`) can build it ahead |
| The new σ differs from 004's in the last digits and flips a close test | 004's tests compare to 1e-9 or better; a flipped decision is a real finding — check its margin before touching a test |
| Whole Color matches at horizon 2 make `verify` slow | Time one match in sub-step 4; if the roster's Color matches take more than a few seconds, fewer matches in `verify` |
| StrykerJS slows badly on the Color tests, or a module cache hides mutants again | Tests build their own space (`buildSpace`); generous timeouts as in 004 |
