# 011-bot-worker — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`, with `e2e/tests/worker.spec.ts`)  ·
**Commits:** the one commit named `011-bot-worker`
**Capability advanced:** `APP-MATCH` — status in `BUILD-PLAN.md` §4 updated to: the bot deciding in
a Web Worker, the page as fallback (011). Risk R2 closed.

## What shipped

- **The bot's turn as question and answer** (engine): `BotTurnController.question()` — the bot's
  view and the seeds of this decision's streams, or `null` when the first roll is due; `apply(decision
  | null)` — the first roll, or hold and roll, or write; an answer out of turn is refused
  (`notRolled`, the new `RuleCode` `decisionDue`). `step(bot)` is the two together, unchanged in
  behaviour: `sim` and the replay harness run on it as before. `streams.ts` gives the seeds as
  numbers (`moodSeed`, `decisionSeeds`, `streamsFrom`).
- **The wire** (`engine/src/bot/wire.ts`): `encodeRequest(question, profileId, moodSeed)` → a plain
  `BotRequest` (cards as written scores and bonus counts, rules by name, the seeds); `decodeRequest`
  parses it at the edge into a `BotView` and **streams** — the seeds end at the decoder (D-029);
  `decodeDecision(data, request)` checks a reply whole against its request: a legal box, a roll left
  for a hold, finite values, the profile's own quirk. `Answerer` — one request in, one `Decision`
  out; nothing kept between requests but the tables.
- **The app's deciders** (`app/src/bot/`): `protocol.ts` (`{ id, request }` in, `{ id, decision }`
  or `{ id, error }` out; `serve` is the worker's whole logic), `bot.worker.ts`, `Decider`,
  `LocalDecider` (in the page, the same `Answerer`), `WorkerDecider` — matches replies by id; from
  the first failure (no worker, an error or messageerror event, a malformed or error reply, a request
  that cannot be posted) every pending and later request goes to the page, for good; no retry, no
  timeout (D-030). A real `Worker` is a `BotPort` (checked at compile time). Nothing in the app uses
  it yet: 012 does.
- **Tests:** engine unit (`streams`, `wire` — 46 cases), integration (`question` / `apply`; 21 whole
  matches through the wire equal to the direct path, `wire.matches.test.ts`); app unit (`protocol`),
  jsdom (the deciders' contract over an in-process port that structured-clones both ways; nine
  faults); e2e `worker.spec.ts` — every decision of the fixed bot matches made in a real Worker equals
  Node's direct replay, line for line, in Chromium and WebKit; and a worker that throws on its 50th
  request hands the rest to the page, the decisions unchanged.
- **R2's bench** (`app/bench.html`, `app/src/bench/`, `app/vite.bench.config.ts` → `app/dist-bench/`,
  never in the app's build; https via `BENCH_CERT` / `BENCH_KEY`): the Magister's horizon-2 Color
  decision with two rolls left, n = 59 (the slowest of 59 bounds the 95th percentile at 95%
  confidence), warm, in the page and cold; "Phases" times each part of the search and three plain
  loops.
- **Decisions** D-027 (011 split: the worker now, the Battle screen 012, menus 013, PWA 014), D-028
  (the bot's turn shown step by step, its reason in detail, portraits in 012), D-029 (the seeds cross
  to the worker; its decoder holds them, `GAME-DESIGN.md` §8.7), D-030 (a failed worker: the page
  decides), D-031 (the budget is the pace of the bot's turn; phones measured over https,
  `GAME-DESIGN.md` §8.10).

## R2, measured

Over https, from `https://home.gekht.us/e/yacht-bench/` (the user's server):

| Where | Warm median / slowest | On the page median / slowest | Cold median / slowest |
|---|---|---|---|
| Chromium 158, desktop | 4.8 / 7.4 ms | 5.1 ms | 104 / 137 ms |
| WebKit 27.2, desktop | 16 / 19 ms | 10 ms | 79 / 102 ms |
| Chrome, Samsung Galaxy S23 | 7.1 / 11.5 ms | 20.9 / 28.7 ms | 180 / 239 ms |
| Safari, iPhone 17 Pro | 6 / 10 ms | 11 / 21 ms | 52 / 64 ms |

Cold — a new worker to its first decision — is paid once a session. Over http on the local network
the desktops and the S23 read the same; the iPhone read ten times slower (the step's `STATE.md`).
On the S23 the page is three times slower than the worker — another reason to keep the bot in its
worker. Both phones are flagships (the S23 from 2023); R2 named a mid-range phone, which was not
measured — the S23's slowest warm decision, 11.5 ms, is the argument that one would fit too.

## Deviations from the design

- `question()` changes nothing and `apply()` opens the turn (the design had `question()` open it);
  the new `RuleCode` `decisionDue`.
- `decodeDecision` takes the request it answers, not the rules: the whole decision is checked at
  the edge, a score against the boxes legal for the request's dice and card.
- The bench is measured from a build of its own, not the dev server, which serves the worker module
  by module and inflated the cold start (114–147 ms); and over https, after an iPhone over plain
  http read ten times slower (D-031). "In the page" and "Phases" were added to diagnose that.
- `app/src/bench/phases.ts` reaches into the engine's internals by path — a diagnosis, never built;
  not in the design's module table at first, added there. Kept as a tool for now (the user).
- The engine's tests declare `structuredClone` in `test/support/posted.ts` (the engine's types leave
  it out); `e2e/tsconfig.json` gained the `DOM` lib; the replay harness imports `@yacht/engine`, so
  the bundle holds one copy of the engine (rules compared by identity).

## What this step proved

- The bot decides in a real Web Worker exactly as the engine does directly, in V8 and in
  JavaScriptCore — the wire loses nothing the bot reads (the opponents, the bonuses, the mood, the
  streams), and the bot is handed no seed.
- A worker that dies mid-match costs nothing but speed: the page takes over with the same decisions.
- The worst decision is fast enough everywhere measured, phones included. iOS Safari ran the page
  about ten times slower over plain http from a local address than over https (Speedometer 55 on the
  same phone): a phone is measured over https.
- Break-the-code checks (this step's `STATE.md`) redden the intended tests: the wire without the
  opponents reddens exactly the bots that read the standings.

## Deferred

- The Battle screen, the session for several seats, the bot's turn shown, portraits — 012 (D-027,
  D-028). Mutation testing of `wire.ts` and `WorkerDecider.ts` — the next periodic run (D-018).

## For the next step

- **012** builds `new Worker(new URL('./bot/bot.worker.ts', import.meta.url), { type: 'module' })`
  in `main.ts` and hands it to `WorkerDecider` with a `LocalDecider` fallback; its e2e proves the
  app's own worker bundling (011 proved a blob of the same source). **Start the worker with the
  app**: its cold start (up to 0.25 s on the Android phone) then hides behind the person's first
  turn.
- **After a failure, terminate the worker**: `WorkerDecider` drops the port but cannot stop it (a
  `BotPort` has no `terminate`), and a worker survives an uncaught error in its handler. The
  composition root keeps the `Worker` and terminates it when the decider fails over.
- The session asks `question()`, sends `encodeRequest(q, profile.id, moodSeed(seed, seat))`, and
  `apply`s the answer; it tags its requests by match so that a reply after "Play again" is dropped.
- A decision's `alternatives`, `reason` and `randomness.quirk` are decoded and ready for D-028's
  detailed reason.
