# 011-bot-worker — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | **Engine.** `streams`: the seed-based streams draw what `moodStream` / `decisionStreams` drew (the existing streams tests stand, and every existing bot test with them). `BotTurnController`: `question()` is `null` before the first roll and gives a view after it; `apply(null)` rolls first; `apply` of a hold holds exactly the mask and rolls; of a score writes the box and ends the turn; `apply` of a decision when the first roll is due, or of a hold with no roll left, is refused (`RuleViolation`). `wire`: a decoded request's card has every written score, both bonus counts and the totals of the original; its opponents likewise, in order; its rules are the engine's own config; `decodeRequest` refuses each malformed field (an unknown profile or rules, a die out of range, a box not in the rules, a score that is not an integer, rolls used outside 1–3, a missing field) with a `WireError`; `decodeDecision` refuses mask 31, mask 32, a negative or fractional mask, a box of the other rules, an unknown kind, a value that is not a finite number, a malformed alternative, a quirk that is not the profile's; and a decoded request holds streams, not numbers. **App.** `protocol.serve`: a request gives a decision under the same id; a malformed one gives an error under its id; a message without a readable id gives an error without one | every rule of the wire, alone and exhaustively |
| 1 Unit (Node), volume | `wire.matches.test.ts`: whole matches (every profile against Timmy, both rules, a few seeds) played by `question()` → `encodeRequest` → `Answerer` → `apply` give the same decisions as `step(bot)` | that the wire loses nothing the bot reads — the opponents, the bonuses, the mood, the streams — over every kind of position a match produces |
| 2 Component (jsdom) | The `Decider` contract, run against `LocalDecider` and against `WorkerDecider` over the in-process port: a bot match played through it gives the decisions of `step(bot)`. `WorkerDecider` answers two requests sent at once each with its own decision | the asynchronous path and structured cloning, without a browser |
| 3 Fault injection (jsdom) | `WorkerDecider` with a port that: errors before the first request; errors with a request pending; replies with a malformed decision; replies `{ id, error }`; replies with an unknown id; replies twice; is `null` (the worker could not be built). Each: the decisions still equal `step(bot)`'s, the fallback took over, a later request goes to the fallback, nothing rejects unhandled | what a healthy worker never does |
| 4 Acceptance (Playwright) | `e2e/tests/worker.spec.ts`, once per browser engine (the phone projects skip, as `replay.spec.ts` does): the fixed bot matches through `WorkerDecider` over a real `Worker` equal Node's direct replay, line for line; and one match (the Magister against Timmy, Color) through a worker that throws, uncaught, on its 50th message, equal too | the real `Worker`, `postMessage` and structured clone in V8 and JavaScriptCore; a real worker's `error` event and the fallback in a real engine |

**Expected values.** No number from the code under test is pasted anywhere. The reference for every
decision is the direct path, `BotTurnController.step(bot)` — the one `sim` calibrated (step 009) and
the cross-engine replay already proves the same in Node, Chromium and WebKit (D-019). The wire's
cards are checked against the scores written into them in the test itself. Invariant: a whole match
through the wire takes as many decisions as through `step`.

**R2 — measurement, not a test.** The worst case: the Magister's horizon-2 Color decision with two
rolls left, at positions taken from played matches. §8.10's budget (≤ 100 ms) is per decision, so
the verdict is on the **95th percentile**, judged without assuming a distribution: of `n` decisions,
the slowest is above the 95th percentile with probability `1 − 0.95ⁿ`; for 95% confidence
`0.95ⁿ ≤ 0.05`, so **n = 59**. If the slowest of 59 is within 100 ms, the 95th percentile is within
budget at 95% confidence; if not, the count above 100 ms is reported. Warm: 59 decisions in one
worker after one to warm it. Cold — a new worker, its tables built, its first decision — 59 starts,
judged the same way (cold happens once a match, so its own percentile, not the warm one's). Each
reported with its median and slowest. Measured in desktop Chromium and WebKit through Playwright,
and on the user's iPhone and Android phone — all from the bench's own build (`app/vite.bench.config.ts`), the worker one bundled file as it ships.

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The turn in two halves.** `streams` gains the seeds; `BotTurnController` gains `question` / `apply`, `step` composed of them | the new layer 1 tests green; every existing engine, sim and replay test green unchanged |
| 2 | **The wire and the answer.** `wire.ts`, `Answerer`, their exports | layer 1 `wire` tests and `wire.matches.test.ts` green; coverage of both modules |
| 3 | **The deciders.** `protocol`, `bot.worker.ts`, `Decider`, `LocalDecider`, `WorkerDecider`, the in-process port in `app/test/support/` | layers 1–3 of the app green |
| 4 | **The real worker.** The replay harness gains a driver through a `Decider`; `worker.spec.ts` bundles the harness and `bot.worker.ts` and runs them in the page | layer 4 green in Chromium and WebKit |
| 5 | **R2 measured.** `app/bench.html` and `bench.ts`; Playwright on desktop, the user's phone by hand | the numbers in this step's `STATE.md`; `BUILD-PLAN.md` R2 and `GAME-DESIGN.md` §8.10 carry the result |
| 6 | **Close.** Break-the-code checks (below), `npm run verify`, `SUMMARY.md`, the documents | `npm run verify` |

**Break-the-code checks** before closing, each in a copy-aside file: `encodeRequest` drops the
opponents' cards — `wire.matches.test.ts` goes red (Margo and the Magister read the standings) and
the wire's unit test; `decodeDecision` accepts mask 31 — the wire's unit test goes red;
`WorkerDecider` ignores the port's error event — the layer 3 tests with a pending request go red
(they hang until the test's timeout: acceptable, but noted), and the dying-worker e2e;
`decodeRequest` builds the choice stream from the quirk's seed and back — the wire's unit test and
`wire.matches.test.ts` go red (a seed number instead of a stream does not compile); `apply` holds the mask's complement —
the `BotTurnController` tests and every replay go red.

## Gate

`npm run verify` — with `worker.spec.ts`, in Chromium and WebKit.

## Risks

- **`structuredClone` in the jsdom project.** If Vitest's jsdom environment does not expose it, the
  in-process port takes Node's own; exposed in sub-step 3.
- **A blob worker under the harness's page.** `page.setContent` gives an `about:blank` origin; if a
  blob `Worker` is refused there, the harness page is served by `page.route` from a fake origin
  instead. Exposed at the start of sub-step 4.
- **The phone cannot reach the dev server** (firewall, another network). Then the bench page is
  built into a separate static folder the user opens however they can — decided with the user in
  sub-step 5.
- **R2 over budget on the phone.** A finding recorded with its numbers; what to do about it (a
  lower horizon on slow devices, a faster search) is a decision for the user, outside this step.
