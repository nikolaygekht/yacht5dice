# 012-battle-screen — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

A person plays a Battle against one bot on the match screen. The bot decides in its worker (011),
and its turn plays in the tray step by step with its reason (D-028). The opponent has a panel, a
portrait and a column in the card, and the end shows who won.
**Verified by** e2e in Chromium and WebKit, at 390×844 and 1440×900. It plays a Battle against
Margo to the end, the person following a fixed policy written in the test, and the bot's card on
screen equals the card Node's engine gives Margo for the same seed and the same moves. Margo reads
the standings (`tableAwareness` 1), so the person's moves reach her decisions.

**Capability:** `APP-MATCH` (`BUILD-PLAN.md` §4), D-027's 012  ·  **Governing sections:**
`GAME-DESIGN.md` §7.2 (Battle, the person first), §8.1 and §8.7 (what the bot may know), §8.9 (the
`Decision`), §9 (the roster), §9.2 (the quirks) / `UI.md` §2, §3 / D-025, D-026, D-028, D-030, D-031,
D-033–D-035

## Not in this step

- **The menus** — choosing the mode, the rules and the opponent; P-4; Esc = Menu: step 014 (D-036). Here
  the address says it (`?opponent=margo`), as `?rules=` and `?seed=` do since 010.
- **Free game with several seats, Duplicate** — 014. The session is designed for N seats, but only
  the solo Free game and Battle are wired to the screen.
- **The characters' lines, roll animation, sound** — `POLISH`. The characters play silently for now
  (D-035): no static line, no quirk's words; a quirk shows only with `?debug`.
- **Saving a match** — `SAVE`. A reload starts a new match.
- **The PWA** — 015.
- **The bots' risk criterion** — `μ + λσ` keeps dominated holds (D-036): step 013-bot-risk.

## Modules

Folders by purpose (D-010). *New* or **changed**.

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `app/src/launch.ts` | Entity (rule) | **changed**: also reads `opponent` — a roster id → a Battle against that bot; none, or an unknown one → the solo Free game, as today; and `debug` — present → the bot's alternatives shown (D-033) | parsed once, at the edge |
| `app/src/match/lineUp.ts` | Entity (rule) | *new*: the launch's match set up once: the mode (`freeGame` / `battle`), the line-up, each seat's profile, if any | mode resolved once, never `if (battle)` downstream (§3.2) |
| `app/src/match/matchView.ts` | Entity (rule) | **changed**: the view of N seats. Each seat: who it is (you, or a profile id), its card's written boxes and totals, on turn or not. The person's open boxes with "+N" (P-3) only on the person's turn. The bot's turn when one is shown: its dice, rolls used, the step shown, its decision. The mode | one projection of the engine's match; still every score from the engine |
| `app/src/match/botTurnView.ts` | Entity (rule) | *new*: a `Decision` as the reason shows it: the action (keep these dice / score N in a box), the targets; for debugging, the quirk's id and the chosen and the alternatives with their raw values, best first | plain values; the strings choose the words |
| `app/src/match/selection.ts` | Entity (rule) | **changed**: on the bot's turn only skip acts — Enter, or a tap on the skip button. Every other key and tap does nothing | the same one rule for keys and taps (D-026) |
| `app/src/match/MatchSession.ts` | Controller | **changed**: plays a match of the line-up. The person's commands as in 010. After the person writes, it plays every bot turn due: ask (`question` → `encodeRequest` → `Decider`), wait for the answer and for the pace together, `apply`, tell the listeners. `skip()` ends the pace for the rest of this bot turn | takes a `Decider`, a `Pace`, the seed source; `subscribe(listener)` |
| `app/src/match/Pace.ts` | Boundary (interface) | *new*: `wait(): Promise<void>`, the beat of a bot's step (about 0.7 s, D-028); `timerPace(ms)` over `setTimeout` | the clock's only appearance |
| `app/src/bot/WorkerDecider.ts` | Controller | **changed**: an `onFail` hook, called once when it fails over (D-030) | so the composition root can terminate the worker (011's `SUMMARY.md`) |
| `app/src/main.ts` | Boundary | **changed**: builds the worker at start (`new Worker(new URL('./bot/bot.worker.ts', import.meta.url), { type: 'module' })`, `null` if that throws), `WorkerDecider` over it with a `LocalDecider` fallback, and terminates the worker on fail-over; `timerPace(700)` | the composition root; the worker starts with the app, so its cold start hides behind the person's first turn |
| `app/src/App.svelte` | Boundary | **changed**: reads the view again whenever the session tells it something changed | `subscribe` in place of the counter |
| `app/src/portraits/Portrait.svelte` | Boundary | *new*: the seven portraits, from `Portrait.dc.html`: `who`, `size`, round or square | 014 reuses it (D-028) |
| `app/src/match/OpponentPanel.svelte` | Boundary | *new*: the opponent's portrait, name, total, upper progress, "playing" / "up next"; the last turn's summary | no line (D-035) |
| `app/src/match/BotTurn.svelte` | Boundary | *new*: the bot's turn in the tray: its dice and holds, "roll N of 3", the reason panel (the alternatives only with `?debug`), the skip button | the sketch's layout (step 1) |
| `app/src/match/ScoreCard.svelte`, `MatchEnd.svelte`, `MatchScreen.svelte`, `PlayerPanel.svelte` | Boundary | **changed**: a column per seat, the box a bot has just written marked; the Battle end (`DeskEnd`'s and `End`'s battle variant): who won, both totals, by how much; the mode line from the view | |
| `app/src/strings/en.ts` | Entity (data) | **changed**: Battle, the characters' names, the bot's turn and its reason | D-001; English only (D-032); no lines (D-035) |

**The engine does not change.** Battle (`battle`), `BotTurnController.question` / `apply`, the
wire and the roster exist. If the design finds it needs an engine change, that is a deviation.

## The bot's turn, in order

1. The person writes. The match passes the turn to the bot, and the view shows the bot's turn with
   no dice yet. The person's input now does nothing but skip.
2. **Each step**: `q = question()`. If there is one, the request goes to the `Decider`. The session
   waits for the decision **and** for one beat of the pace, both together, so a decision is ready
   within the step that shows it (D-031). Then `apply`, and the listeners are told. The steps are:
   the first roll, each hold-and-roll, and the write.
3. After the write, one more beat with the written box marked. Then the person's turn opens.
4. **A decision refused** (the decider rejects — a bug, D-034): the session writes the dice on the
   table in the open box that scores most, and the turn ends as after a write.
5. **Skip** ends the beats for the rest of this bot turn. The decisions are still asked one at a
   time, but nothing waits on the clock, so the turn finishes within its few decisions' time
   (≤ 20 ms each warm, D-031).

**Rejected: running the bot's turn ahead and replaying it.** The engine would finish the turn at
once, and the screen would play back recorded steps. The view reads the live match, so it would
need snapshots of past states — a second source of truth for what the screen shows. Pacing the
engine itself keeps one.

**A match replaced mid-turn.** "Play again" is not reachable during a bot turn (D-028), but the
session still tags each turn's loop by the match it belongs to. A decision that arrives for a match
no longer played is dropped, as 011's `SUMMARY.md` asks.

## Public surface

- `MatchSession`: `view`, `run(command)` (skip is the command `skip`), `subscribe(listener) →
  unsubscribe`, `idle()` (the bots' turns being played, for tests); the setup takes the rules, the
  line-up, debugging, the seed and the seed source, a `Decider` and a `Pace`.
- `matchView(match, turn, setup, shown)`: `setup` — the rules, the line-up, debugging; `shown` — what
  the session shows beyond the engine (`BotShown`: the bot's seat, rolls, dice, the dice kept, the
  decision shown and the score options of its dice; each seat's last write). `MatchView` gains
  `mode`, `seats` (who, totals, on turn, last write), `bySeat` on each box, `bot`, `debug`; the
  person's dice and open boxes only on the person's turn.
- `botTurnView(shown, opponent)`; `selection`'s input and command `skip`; `lineUp`'s `OPPONENTS`,
  `lineUpFor`, `modeRules`, `seatKinds`, `profileOf`; the strings' `opponentName`, `modeName`.
- `Launch` gains `opponent: ProfileId | null`.
- `Pace`, `timerPace`; `WorkerDecider`'s `onFail`.
- Nothing new is exported from the engine.

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| the bot's decisions | `Decider` (011) | `LocalDecider` — the real engine, no worker; a hand fake that answers on demand, or never | the bot's turn at layer 2; a decider that never answers, layer 3 |
| the pace | `Pace` | a fake whose `wait()` resolves when the test says, or at once | the steps one at a time; skip; no real time in any layer 1–3 test |
| the seed | `SeedSource` (010) | a fixed function | a known match |
| the dice | `ModeRules` (010's `scripted.ts`) | a scripted mode with written dice | the bot's moves with known dice |
| the worker | `BotPort` (011) | the in-process port of `test/support/ports.ts` | `onFail` called once on fail-over |

## Decisions

- **A decider that rejects** (D-034): the session writes the dice on the table in the open box that
  scores most (ties in card order), through `TurnController.finish`, and the match goes on; no
  error is shown.
- **The alternatives and the quirk are for debugging** (D-033, D-035): the player reads the move and
  the aim; `?debug` adds the quirk's id and the chosen and the alternatives with their raw `value`,
  unexplained.

- **`?opponent=<id>` makes a Battle**, no `mode` parameter. The menus (014) replace the address as
  the way in; until then, one parameter is all the e2e needs.
- **The bot's turn plays on the dice pane.** On a phone, writing from the card already returns the
  selection to the dice (010's `START`), so the bot's turn is in view. During the turn the "Score…"
  and Roll buttons give way to the skip button, so there is no way to the card pane. Its summary
  stays in the opponent's bubble afterwards.
- **The pace is 700 ms a beat**, in `main.ts` only (D-028: tuned by hand).

## Open questions

None — the review of step 1 settled them (D-033–D-035).

