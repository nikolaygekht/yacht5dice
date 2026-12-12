# 020-app-lineup — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

A match is set up only in a shape the game plays — one person; two named people; a person and a
bot — and the type says so; the menus' conversion is the one way to make it, in the tests too. The
match's end reads who won and by how much from the engine's standings, not from the first two
totals. A name typed with markup is shown as text. Verified by `tsc` refusing the other shapes, by
the end's outcome tested without a component (both winners, a draw, solo), and by a name with markup
rendered literally.

**Capability:** `APP-MATCH` (`BUILD-PLAN.md` §4)  ·  **Governing sections:** `GAME-DESIGN.md` §2.2,
§7.1–7.3; D-042, D-043 ([`016-modes/CODEX-REVIEW.md`](../016-modes/CODEX-REVIEW.md) B, C, the
input boundaries)

## Not in this step

- The engine's Free game stays one to four seats, bots allowed (016): the simulator plays it.
- A visible-step value for the new game: done in 016 (`data-shows`).

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `app/src/match/lineUp.ts` | Entity | `LineUp` as the three shapes, tuples; `lineUpFor` gone | `inTurnOrder` keeps the shape |
| `app/src/menu/setup.ts` | Entity | `lineUpOf` makes only those shapes | unchanged in what it returns |
| `app/src/match/matchView.ts` | Entity | `outcome`: solo, a draw, or the winner's seat and margin, from `standings`; "me" falls back to seat 0, a person in every shape | `firstPerson` and its throw go |
| `app/src/match/MatchEnd.svelte` | Boundary (view) | The verdict and margin from `view.outcome`; the words, plurals and typography stay here | |
| `app/src/strings/index.ts` | Entity | `modeName(mode: ModeName)`: no import of `setup` | |
| `app/test/support/*` | — | Line-ups through `lineUpOf` | the expected seats asserted on their own |

## Seams

None new: the view is a pure function of a match; the screens are rendered in jsdom.

## Decisions

- **The tuples live in the app**: the engine keeps its broader `SeatKind[]` for the simulator.
- **`outcome` is the view's**, not the component's: who won is a rule (§2.2's places); how it is
  said is the screen's.
