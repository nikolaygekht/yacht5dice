# 011-bot-worker — state

Live during phase 6 only. Short, current, and deleted-by-replacement rather than appended to
forever. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and decisions to
[`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** —

## Done so far

- [x] step 1 — the turn in two halves: `streams` seeds, `question` / `apply`, `step` composed; a new
  rule code `decisionDue`
- [x] step 2 — the wire and the answer: `wire.ts`, `Answerer`; 21 whole matches through the wire
  equal the direct path (2 s)
- [x] step 3 — the deciders: `protocol`, `bot.worker.ts`, `Decider`, `LocalDecider`, `WorkerDecider`;
  the contract and nine faults in jsdom
- [x] step 4 — the real worker: `worker.spec.ts` green in Chromium and WebKit (a blob worker under
  `setContent` works in both; the risk did not materialise)
- [x] step 5 — R2 measured: desktop, Android and iPhone — the iPhone over https (below)
- [x] step 6 — close: break-the-code checks, `npm run verify`, `SUMMARY.md`

## Measurements

Coverage after each sub-step on the files it changed; mutation results before close
(`DEV_APPROACH.md` §4, "Measuring it"). Each gap or surviving mutant with the reason it stays.

- Step 1: `BotTurnController.ts` 100%; `streams.ts` 100% across the unit and integration projects.
- Step 2: `wire.ts` 100% lines, 96% branches — the uncovered branch is the rethrow of an error that is
  neither a `RuleViolation` nor a `WireError` (none can arise); `Answerer.ts` 100%.
- Step 3: `WorkerDecider.ts` 100% lines (90% branches: `#fail` on a port already failed);
  `protocol.ts` 89% lines — the rethrow of a thrown non-`Error`; `bot.worker.ts` 0% in Vitest, run
  at layer 4 only (two lines of wiring).
- Step 5: `bench.ts`, `phases.ts` have no tests — measuring pages, development only, not built into
  the app.
- Mutation: not run in this step (D-018: periodically); the new logic — `wire.ts`, `WorkerDecider.ts` —
  is a candidate for the next run.

**R2** (`app/bench.html`, built by `vite.bench.config.ts` into `app/dist-bench/`, the worker one
bundled file as it ships; the Magister's horizon-2 Color decision with two rolls left; n = 59 each,
the slowest of 59 bounds the 95th percentile at 95% confidence):

| Where | Warm median | Warm slowest | Cold median | Cold slowest | Verdict |
|---|---|---|---|---|---|
| Chromium 158, desktop (Windows, 32 cores) | 4.8 ms | 7.2 ms | 123 ms | 138 ms | warm within 100 ms; cold not |
| WebKit 27.2 (Playwright), desktop | 15.0 ms | 17.0 ms | 95 ms | 101 ms | warm within 100 ms; cold 1 of 59 over |
| Chrome 158, the user's desktop, by hand | 4.5 ms | 6.9 ms | 107.4 ms | 112 ms | warm within 100 ms; cold not |
| Safari (WebKit 605.1.15), the user's iPhone, by hand | 148 ms | 154 ms | 530 ms | 550 ms | **warm over 100 ms** — every decision of the worst case; cold ≈ 0.5 s |
| — again, with the run on the page's thread added | ≈ 140 ms (page ≈ 140 ms) | | ≈ 520 ms | | the page as slow as the worker: not the worker — the search itself |
| Chrome 158, the user's Android phone (Samsung Galaxy S23), by hand | 8.4 ms | 16.1 ms | 195 ms | 243 ms | warm within 100 ms; cold not |
| Chromium 158, desktop, over https (home.gekht.us) | 4.8 ms (page 5.1) | 7.4 ms | 104 ms | 137 ms | the same as over http |
| WebKit 27.2, desktop, over https (home.gekht.us) | 16 ms (page 10) | 19 ms | 79 ms | 102 ms | the same as over http |
| **Chrome, Samsung Galaxy S23, over https (home.gekht.us)** | **7.1 ms** (page 20.9) | **11.5 ms** (page 28.7) | **180 ms** | **239 ms** | **warm within 100 ms; cold once a session** — as over http |
| **Safari, the user's iPhone 17 Pro, over https** (a self-signed certificate, the local network) | **6 ms** | **9 ms** | **58 ms** | **80 ms** | **warm and cold within 100 ms** |
| **Safari, iPhone 17 Pro, over https (home.gekht.us)** | **6 ms** (page 11) | **10 ms** (page 21) | **52 ms** | **64 ms** | **warm and cold within 100 ms** |

The iPhone is an iPhone 17 Pro, Lockdown Mode and Low Power Mode off: ten times desktop WebKit
(15 ms in a worker, 8 ms on the page) and eighteen times the Android phone, in the worker and on the
page alike — so not a throttled worker but the search running far slower in iOS's JavaScriptCore,
for a reason not found yet. In desktop WebKit the page is also faster than the worker (8 against
15 ms).

The diagnosis (`app/src/bench/phases.ts`, the "Phases" button): each part of the search timed alone
on the page's thread, and three plain loops. Desktop: scoreNow 1.2 / 2.0 ms (Chromium / WebKit),
E_1 0.3 / ~0, E_2 3.6 / 7.0, targetBoxes 2.4 / 2.0; 10⁷ integer steps 7.2 / 7.0, 10⁶ Map set + get
16 / 9, 10⁶ small objects 1.2 / 1.0. **The iPhone: every line about ten times the desktop's, the
plain integer loop included** (the user, read off the page). So no part of our search is the cause:
that iPhone ran any JavaScript on this page about ten times slower — as without the optimising JIT.
The page was served over plain http from a local address.

**Resolved.** Speedometer 3.1 over https on the same iPhone: 55 (the user's desktop: 31) — its JIT
works. The bench served over https (a self-signed certificate, `BENCH_CERT` / `BENCH_KEY` in
`vite.bench.config.ts`): 6 ms warm, 58 ms cold. iOS Safari ran this page about ten times slower over
plain http from a local address — why is not ours to know; the game is served over https only
(`BUILD-PLAN.md` §3.4), and a phone is measured over https (D-031).

Cold = a new worker from its construction to its first decision (script start, the tables built, an
unoptimised first search). From the dev server (every module a request of its own) cold read
114–147 ms: not the app's figure, hence the built bench. Cold is paid once a session, not once a
decision: 012 should start the worker with the app, so that the person's first turn hides it.

## Notes for the next session

What someone resuming this step needs that is not obvious from the diff: a half-finished refactor, a
test that is failing on purpose, a command that must be re-run.

- The engine's types leave out `structuredClone` (the engine is pure); its tests get it from
  `engine/test/support/posted.ts`.
- `e2e/tsconfig.json` gained the `DOM` lib: the harness runs in the page and imports `app/src/bot`.
- The harness imports `@yacht/engine`, not `../../engine/src/index`: one copy of the engine in the
  bundle (the rules are compared by identity).

**Break-the-code checks** (each file copied aside, restored, `md5sum` checked):

| Break | Went red |
|---|---|
| `encodeRequest` drops the opponents' cards | the wire's unit test; in `wire.matches.test.ts` exactly the bots that read the standings (Iris, Frank, Margo, the Magister) |
| `decodeDecision` accepts mask 31 | the wire's unit tests "all five held", "a malformed alternative" |
| `decodeRequest` swaps the choice and quirk seeds | the wire's streams test; every match of `wire.matches.test.ts` |
| `apply` holds the mask's complement | `BotTurnController` tests; the matches |
| `WorkerDecider` ignores the port's error event | the two layer 3 error-event tests (one by hanging to its timeout); the dying-worker e2e |

## Deviations from the plan

Each one: what changed, why, and where `DESIGN.md`/`PLAN.md` were updated to match. Carried into
`SUMMARY.md` when the step closes.

- `question()` changes nothing; `apply()` opens the turn (the design had `question()` open it). An
  answer out of turn is refused: `notRolled`, and a new `RuleCode`, `decisionDue`. `DESIGN.md`
  updated.
- `decodeDecision` takes the request it answers, not the rules alone: it checks a score against the
  boxes legal for the request's dice and card, a hold against the rolls left, the quirk against the
  profile's — the whole decision at the edge.
- R2's bench is measured from a build of its own (`app/vite.bench.config.ts` → `app/dist-bench/`,
  ignored by git and ESLint), served by `vite preview --host`, not from the dev server: the dev
  server serves the worker module by module, which inflates the cold start. `DESIGN.md` and
  `PLAN.md` updated.

## Blockers

What is stopping progress and what would unblock it.
