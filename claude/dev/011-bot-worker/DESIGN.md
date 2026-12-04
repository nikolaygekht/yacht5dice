# 011-bot-worker — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The bot decides in a Web Worker. The engine's bot turn splits into a question (the view and the
decision's seeds) and its answer (a `Decision`), the question crosses to the worker as plain data,
and if the worker fails the page decides instead. The bot itself, past the worker's decoder, is
handed nothing more than today.
**Verified by** an e2e harness that replays the fixed bot matches of the cross-engine replay (every
profile against Timmy, Classic and Color, every layer of randomness on) with every decision made in
a real `Worker`, in Chromium and WebKit, and gets the same decisions, number for number, as Node's
direct `BotTurnController.step`, with a worker killed mid-run as well. R2 is measured, not gated.

**Capability:** `APP-MATCH` (`BUILD-PLAN.md` §4), the bot half of D-022's 011 (D-027)  ·  **Governing
sections:** `GAME-DESIGN.md` §8.1 (what the bot may know), §8.7 (its streams, never the seed), §8.9
(the `Decision`), §8.10 (the budget) / `BUILD-PLAN.md` §3.2, R2 / D-019

## Not in this step

- **Any screen.** No Battle, no opponent's panel, no bot's turn shown (D-028), no portraits, no
  `?opponent=` parameter: step 012-battle-screen. The app as built does not use the bot yet.
- **The session for several seats.** `MatchSession` and `matchView` stay one seat; 012 redesigns
  them.
- **The real build's worker.** The app constructs its worker (`new Worker(new URL(…),
  { type: 'module' })` in `main.ts`) in 012, when something uses it; 012's e2e proves that bundling.
  Here the harness runs the same worker source, bundled at test time.
- **Fixing R2.** If a decision is over budget on the phone, that is a finding for `STATE.md` and
  `BUILD-PLAN.md` §6, not a change to the search in this step.

## Modules

Folders by purpose (D-010).

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `engine/src/bot/streams.ts` | Entity (rule) | The bot's seeds as numbers: `moodSeed(seed, seat)`, `decisionSeeds(seed, seat, round, rollsUsed)` → `{ choice, quirk }`, and `streamsFrom(seeds)` | **changed**: `moodStream` and `decisionStreams` become their compositions, drawing exactly as before |
| `engine/src/bot/BotTurnController.ts` | Controller | The bot's turn in two halves: `question()` gives the view and the decision's seeds, or `null` when the first roll is due, and changes nothing; `apply(decision \| null)` opens the turn and rolls first, or holds and rolls, or writes; an answer out of turn is refused (`notRolled`, the new `decisionDue`) | **changed**: `step(bot)` stays, as `apply(question && bot.decide(…))` — `sim` and the replay harness keep calling it |
| `engine/src/bot/wire.ts` | Entity (rule) | The question's plain form and back: `encodeRequest(question, profileId, moodSeed)` → `BotRequest`; `decodeRequest(unknown)` → the profile, the rules, a `BotView` with read-only cards, and the mood's and the decision's **streams** — the seeds end here — or a `WireError`; `decodeDecision(unknown, request)` → a whole `Decision`, checked against the request it answers (a legal box, a roll left for a hold, the profile's quirk) | parse once, at the edge (§3.4); cards cross as their written scores and bonus counts, rules by name |
| `engine/src/bot/Answerer.ts` | Controller | One request in, one `Decision` out: decodes it, builds the profile's `Bot` for the rules with the request's mood, decides with the request's streams | stateless across requests; keeps the tables per rules, built once from the shipped data; a `Bot` per request is cheap — its dice space is the module's, built once (`spaceFor`) |
| `app/src/bot/protocol.ts` | Entity (rule) | The worker's envelope: `{ id, request }` in, `{ id, decision }` or `{ id, error }` out; `serve(message, answerer)` is the worker's whole logic | pure, tested in Node |
| `app/src/bot/bot.worker.ts` | Boundary | The worker: `self.onmessage` → `serve` → `postMessage` | a few lines; the only place `self` of a worker appears |
| `app/src/bot/Decider.ts` | Boundary (interface) | `decide(request): Promise<Decision>` — what the app's session (012) will depend on | narrow enough to fake in three lines (§3.2, ISP) |
| `app/src/bot/LocalDecider.ts` | Controller | Decides in the page, through the same `Answerer` | the fallback, and the reference in contract tests |
| `app/src/bot/WorkerDecider.ts` | Controller | Sends a request to a `BotPort`, matches the reply by id, decodes it; once the port fails — an error event, a malformed reply, or no port at all — sends every pending and later request to its fallback `Decider` | takes the port and the fallback; constructs neither |
| `app/bench.html`, `app/src/bench/bench.ts`, `phases.ts` | Boundary | R2's measurement: decisions of the worst case timed in the worker, cold and warm, and on the page; `phases.ts` times each part of the search and plain loops (a diagnosis — it imports the engine's internals by path) | never in the app's build (its input is `index.html` alone); built like the app by `app/vite.bench.config.ts` into `app/dist-bench/` and served with `vite preview --host`, so a phone measures the worker as it ships |

## Public surface

- **Engine, added:** `moodSeed`, `decisionSeeds`, `streamsFrom`, `type DecisionSeeds`;
  `BotTurnController.question()`, `.apply()`, `type BotQuestion`; `encodeRequest`, `decodeRequest`,
  `decodeDecision`, `type BotRequest`, `WireError`; `Answerer`.
- **Engine, unchanged:** `BotTurnController.step`, `moodStream`, `decisionStreams`, `Bot.decide` —
  their behaviour, to the last draw.
- **App:** `Decider`, `LocalDecider`, `WorkerDecider`, `type BotPort`, the protocol's envelopes —
  internal to the app, for 012's session.

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| the worker | `BotPort` — `postMessage(message)`, `onmessage`, `onerror` | an in-process port that runs `serve` on a later microtask, passing both ways through `structuredClone` | layer 2: anything that does not survive cloning fails here, not first in a browser; `WorkerDecider` plays whole matches |
| a failing worker | `BotPort` | hand-written ports: one that errors before or during a request, one that replies malformed, with `{ id, error }`, with an unknown id, twice | layer 3: the decisions stay those of the direct path; no unhandled rejection |
| deciding | `Decider` | `LocalDecider` is the reference; the contract suite runs it and `WorkerDecider` alike | layer 2: both give the decisions of `step` |
| the real worker | a `Worker` from a blob of the bundled `bot.worker.ts` | not faked | layer 4: Chromium and WebKit |
| a dying real worker | a harness worker that runs `serve` and throws, uncaught, on its 50th message | not faked | layer 4: the real `error` event reaches the `BotPort`, and the fallback takes over, in both engines (`terminate()` raises no event and would prove nothing beyond layer 3) |

The engine is not faked anywhere: the bot, its tables and its streams are real and cheap.

## Decisions

- **The question carries seeds, which are the match seed in another form — so the worker's
  decoder is a seed-holder** (D-029). A generator cannot be posted, so the
  worker gets the mood's seed and the decision's two seeds. But `deriveSeed` is a bijection for
  fixed purpose and keys (`rng.ts`), and the purpose is a constant, the round follows from
  `turnsLeft`, `rollsUsed` is in the view, the seat is one of four: whoever holds a decision seed
  can recover the match seed, and with it every die to come. Today `Bot` gets only closures. The
  decision: the trust line stays where §8.7 draws it — around `Bot.decide`. `decodeRequest` turns
  the seeds into streams at the worker's edge, as `BotTurnController` does in the page, and nothing
  past it holds a number; the worker's decoder is a seed-holder like the controller, our code on the
  page's side of the line, not the bot's. `GAME-DESIGN.md` §8.7 says so. *Rejected:* sending pre-drawn stream words and the mood as data — truly
  seedless, but a decision draws an unbounded number of words (rejection sampling in
  `uniformBelow`), and `Bot` would need a second constructor from a ready mood.
- **The worker keeps nothing between requests.** Each request names the profile, the rules and the
  mood's seed; the `Answerer` builds the `Bot` again (the mood draw is cheap; the tables are kept).
  So "Play again", a new opponent, or a restarted worker need no message of their own, and a reply
  that comes after the match changed is the session's to drop by its id (012). *Rejected:* a bot per
  match living in the worker — a second state to keep in step with the session's.
- **The split lives in the engine.** `apply` is the same mask → hold / release → roll → write as
  `step` today; written twice, the app's copy could drift from what `sim` calibrated. *Rejected:* the
  app driving the `TurnController` itself.
- **A failed worker is replaced by the page, for the rest of the session** (D-030). The same `Answerer`
  gives the same decision; the player sees a slower bot, never a broken match. No retry of the
  worker: if it failed once, it would likely fail again mid-turn. **No timeout**: a slow decision on
  a slow phone is not a dead worker, and deciding it twice would only cost more. A worker that loops
  forever would be a bug in the search, which layers 1–4 already exercise.
- **Replies are decoded at the edge, whole.** `decodeDecision` checks the action against the rules
  (a mask in 0–30; a box of the rules), and the rest that 012 will show — the values (finite
  numbers), the alternatives' actions, the reason's boxes, the quirk (one of the profile's ids), the
  mood. A malformed reply, or an `{ id, error }`, counts as a failed worker.
- **The harness's worker is a blob of the bundled source.** It proves the worker code, the wire and
  structured cloning in real engines without the app's build; the app's own worker path is 012's.
- **R2 is measured in the worker, where it will run**, on the worst case: a horizon-2 Color decision
  with two rolls left (the Magister's, from real match positions), cold — the first decision after
  the worker starts, its tables built — and warm. §8.10's budget is per decision, so the verdict is
  on the 95th percentile, not the mean (`PLAN.md`).

## Open questions

- **R2's phones** — an iPhone and an Android phone, both (the user). Whether they reach the dev
  server on the local network is found at the start of sub-step 5.

Resolved with the user: the seeds on the wire (D-029), a failed worker (D-030).
