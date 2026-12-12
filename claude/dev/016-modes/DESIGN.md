# 016-modes — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

A person plays Duplicate against a bot: the same rolls for both, the bot never seeing the person's
turn (`GAME-DESIGN.md` §7.3, §8.1). Two people play face to face on one device: names typed in the
new game, who moves first drawn from the match seed, each turn opening as the last one writes
(§7.1, D-042). Both are chosen in the menus.
**Verified by** e2e in Chromium and WebKit at both sizes. A Duplicate against Margo, chosen in the
menus, plays to its end, and her card equals the card Node's engine gives her for the same seed and
the same moves. Each round's first roll is the same for her and for the person. A face to face game
between two named players plays to its end, the turns alternating, and the end names the winner.

**Capability:** `APP-MATCH` (`BUILD-PLAN.md` §4), D-042's 016  ·  **Governing sections:**
`GAME-DESIGN.md` §7.1–7.3, §8.1, §8.7 / `UI.md` §2 / D-028, D-039, D-041, D-042

## Not in this step

- **More than two players** — never (D-042).
- **Saving names or a match** — `SAVE`. The names are typed each time.
- **A pass screen between face to face turns** — rejected (D-042).
- **The PWA** — 021 (D-043).

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `engine/src/match/order.ts` | Entity | Who moves first among the seats, drawn from the match seed | new; `PURPOSE.order`; pure |
| `app/src/match/lineUp.ts` | Entity | Who plays: a person has a name; Duplicate a mode; the line-up put in turn order for a match's seed | changed |
| `app/src/menu/setup.ts` | Entity | The choice gains solo or face to face, and the two names; Duplicate available | changed |
| `app/src/navigation.ts` | Entity | The moves for the players and the names; Next for Duplicate too | changed |
| `app/src/match/matchView.ts` | Entity | "The person" becomes the person whose turn it is: their dice, their open boxes, their "+N" column | changed |
| `app/src/match/MatchSession.ts` | Controller | Each match in its own turn order (drawn again on Play again); Duplicate's dice from its scenario | changed |
| `app/src/menu/NewGame.svelte` | Boundary (view) | Solo or face to face, the two name fields; Duplicate with the opponent | changed |
| `app/src/match/*.svelte` | Boundary (view) | A panel and a card column per person, named; who moves first on the first turn; the end naming the winner | changed |
| `app/src/strings/en.ts` | Entity (data) | The new texts | changed |

## Public surface

- engine: `firstSeat(seed, seats)` and `PURPOSE.order`.
- `lineUp.ts`: `Who` of kind `person` carries `name: string | null` (null: "You"); `ModeName` gains
  `duplicate`; `inTurnOrder(lineUp, seed)`.
- `setup.ts`: `Setup` gains `players: 'solo' | 'faceToFace'` and `names: readonly [string, string]`;
  `nameOf(setup, i)` gives the name to play under, "Player N" if left empty.
- `navigation.ts`: `choosePlayers`, `chooseName`.
- `matchView.ts`: `MatchView.me`, the seat whose dice are shown.

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| the dice | `ModeRules` | `scriptedMode` / `scriptedBattle` (exist) and a scripted Duplicate | face to face and Duplicate in jsdom |
| the seed | `SessionSetup.seed` | a fixed number | who moves first |
| the bot's answers | `Decider` | `LocalDecider` | Duplicate's bot card against the engine's |

## Decisions

- **Who moves first is the engine's rule** (`GAME-DESIGN.md` §7.1): `firstSeat` draws from the match
  seed by its own purpose, so no other stream moves. The app rotates the line-up before making the
  match, and the engine plays seat 0 first as always. Battle and Duplicate keep the person first
  (§7.2, §7.3); only face to face draws.
- **The person on turn is "me"**. The view shows the dice, the open boxes and the "+N" of the person
  whose turn it is. In Battle and Duplicate that is always the one person, so 010–015's screens do
  not change. Between turns, the next person's panel and column are marked.
- **Names are the line-up's**, not the strings': a typed name is shown as typed (trimmed, at most 16
  characters); empty, it is "Player 1" or "Player 2". The person of a solo game, Battle or Duplicate
  stays "You".
- **Duplicate is Battle's screen** with its own mode line. The fairness is the engine's: the bot's
  question carries the opponents' cards as `Match.opponentsOf` lets it see them — at the round's
  start in Duplicate (§8.7).

Rejected: *a pass screen* (D-042); *the draw in the app with `Math.random`* — the engine owns the
match's randomness, and the same seed must give the same order everywhere (§8.7).

## Open questions

- The sketches' review (PLAN step 1).
