# 022-save — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

A match closed at any moment reopens where it was: the main menu's Continue game plays on from the
same roll, with the same dice and the same bot moves an unbroken match would have had. Leaving a match
asks nothing; a new game asks before it replaces the kept one. **Verified by** e2e in Chromium and
WebKit: a match played some turns, the page reloaded — and offline too — Continue shows the same card
and dice and plays to the end; a Battle reloaded in the bot's turn continues, Margo's card equal to
the engine's for the same seed and moves.

**Capability:** `SAVE` (`BUILD-PLAN.md` §4), the match half; high scores a later step  ·
**Governing sections:** `BUILD-PLAN.md` §3.3 / `UI.md` §2 / D-041, D-045, D-047

## Not in this step

- **High scores** (the user's: a step of their own).
- **A new version offered mid-match**: possible now, but D-045 keeps it on the menu; unchanged.
- **Several kept matches** (D-047, rejected).

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `app/src/save/record.ts` | Entity | `MatchRecord` — format 1: the setup, the seed, the actions (`roll` with the mask of dice kept, `write` with its box); `parseRecord` checks data read from storage, whole, or refuses it | data from storage is untrusted |
| `app/src/save/replay.ts` | Entity | Plays a record's actions on a new match through the engine's controllers: the same dice, the same cards | a refused action throws: the record no longer plays |
| `app/src/match/MatchSession.ts` | Controller | Records every action — the person's command, the bot's step (`BotTurnPlayer` tells it); `record` gives it; a session can start from a record, and if a bot's turn is due it plays it | |
| `app/src/match/BotTurnPlayer.ts` | Controller | Tells its screen each roll with the dice kept, as it already tells each write | |
| `app/src/save/MatchStore.ts` | Boundary | `MatchStore` — `load`, `save`, `clear` of the one kept match; `idbStore` over IndexedDB, asking `navigator.storage.persist()` on the first save | the only place IndexedDB appears |
| `app/src/save/keeper.ts` | Controller | Keeps a session's record in the store after each change; clears it once the match is over | |
| `app/src/navigation.ts` | Entity | No leave question (D-047): Menu goes to the menu; Continue opens the kept match; a new game's Start asks when one is kept — confirm, cancel | `leaving`, `stay`, `leave` go |
| `app/src/menu/MainMenu.svelte` | Boundary (view) | Continue game enabled when a match is kept; a dropped record said once | |
| `app/src/menu/NewGameQuestion.svelte` | Boundary (view) | "Start a new game? Your match in progress — … — will be lost." Start / Cancel, Cancel focused | replaces `LeaveMatch.svelte` |
| `app/src/App.svelte`, `app/src/main.ts` | Boundary / root | The kept record loaded before the menu shows; the keeper on every session | |

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| storage | `MatchStore` | an in-memory fake; `fake-indexeddb` for `idbStore` | Continue, the question, a dropped record; the IndexedDB round trip |
| the pace and the decider | `Pace`, `Decider` | as before | a record taken mid bot turn, resumed |
| the page | the browser | Playwright: reload, offline | the gate |

## Decisions

- **Actions, not state** (D-047): the record is a few hundred bytes and needs no copy of the engine's
  types; the engine turns it into the match.
- **The record is checked whole on load** (`parseRecord`), and replayed inside a guard: a record
  that does not parse or does not play is dropped, never half-shown.
