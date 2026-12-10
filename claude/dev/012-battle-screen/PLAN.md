# 012-battle-screen — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | `launch`: `opponent` accepted for each roster id, refused for an unknown one. `lineUp`: solo → Free game with one seat; an opponent → Battle, the person first (§7.2). `matchView`: two seats with their totals and written boxes; "+N" only in the person's column and only on the person's turn; the bot's turn with its dice and the step shown. `botTurnView`: a hold's dice and targets, a score's box and points; for debugging, the quirk's id and the chosen and the alternatives best first with their values. `launch`: `debug` present or absent. `selection`: on the bot's turn only Enter and the skip tap act | what the screen means with two seats, and the bot's reason, without a DOM |
| 2 Component (jsdom) | `MatchSession` with `LocalDecider` and a fake pace plays a scripted Battle to the end. The steps of a bot turn arrive one beat at a time, and skip finishes the turn at once. The rendered screen: after the person writes, the bot's turn shows in the tray, then its reason, without the alternatives unless `?debug`; Enter skips; the opponent's column fills; the Battle end names the winner. Solo Free game: 010's tests still green | the session's asynchronous loop and the screen following it, beat by beat |
| 3 Fault injection (jsdom) | During the bot's turn: every key but Enter, a tap on a die, on a box, on Roll — nothing happens, nothing throws. A decider that rejects: the bot writes the dice on the table in the box that scores most (a known roll, the box and score worked out by hand), no error on screen, the person's turn opens (D-034). A decider that never answers: the turn stays, skip does nothing harmful. A decision arriving after the match was replaced is dropped. `WorkerDecider` calls `onFail` exactly once on fail-over | what a normal game never produces |
| 4 Acceptance (Playwright) | `battle.spec.ts`: a Battle against Margo, Classic and Color, in Chromium and WebKit at both sizes. The person rolls once and writes the first open box; Enter skips each bot turn, and one turn at least plays at the pace. The bot's card on screen equals Node's for the same seed and moves. The app's own worker answers: no fallback, no error in the console. The solo `match.spec.ts` unchanged | the real build: the app's worker bundling, real timers, both engines, both layouts |

**Expected values.** The Node reference for layer 4 is the engine played directly
(`BotTurnController.step` for the bot, `TurnController` for the person's fixed policy). It is an
independent path: the e2e's bot decides in the app's worker, through the wire. Layer 1 values are
worked out by hand from `GAME-DESIGN.md` §3–6 for scores; a `Decision` given to `botTurnView` is
written in the test, never produced by the bot under test.

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The bot's turn sketched.** Phone and full screen: each step of the turn in the tray, the reason (the move, the targets; the alternatives and the quirk with `?debug`), skip, the opponent's panel with the last turn's summary. The canvas republished | the user's review on the canvas (D-033–D-035) |
| 2 | **What the screen means, for two seats.** `launch`, `lineUp`, `matchView` for N seats, `botTurnView`, `selection` on the bot's turn, the strings | layer 1 green; 010's tests green; coverage of the changed modules |
| 3 | **The session plays the bot.** `MatchSession` with `Decider`, `Pace`, `skip`, `subscribe`, match tags; `WorkerDecider.onFail` | layers 2–3 for the session green |
| 4 | **The screen.** `Portrait`, `OpponentPanel`, `BotTurn`, the card's columns, the Battle end, `App` on `subscribe`; `main.ts` with the worker | layers 2–3 for the screen green; `npm run dev` plays a Battle at both sizes; the user plays it by hand (memory: UI by hand before commit) |
| 5 | **Acceptance.** `e2e/tests/battle.spec.ts` with its Node reference; break-the-code checks | `npm run verify` |

**Break-the-code checks** before closing, each in a copy-aside file. The session hands the bot the
person's seat for its turn: the e2e card comparison goes red. `selection` lets Space hold a die
during the bot's turn: layer 3 goes red. The session skips the pace always: the layer 2 beat test
goes red. `matchView` shows "+N" in the bot's column: layer 1 goes red.

## Gate

`npm run verify` — with `battle.spec.ts`, in Chromium and WebKit at both sizes.

## Risks

- **Timing in e2e.** A paced turn is real time: 17 bot turns at about four beats each is close to a
  minute a match. The e2e skips all but one turn.
- **The phone's height.** The reason panel and the opponent's line compete with the tray for
  844 px. The sketch settles it first.
- **The app's worker bundling** is new (011 proved a blob of the same source). If Vite's
  production worker does not load under the e2e's sub-path, that shows on the first e2e run of
  step 5. A quick check in step 4 with `npm run build && npm run preview` exposes it early.
