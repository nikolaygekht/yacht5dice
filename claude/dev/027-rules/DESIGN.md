# 027-rules — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The Rules screen (D-052): a Classic | Color switch, and for the rule set shown a turn, the scorecard
with every box's demand and score, the bonuses, the Joker and the ways to play — every number read
from the rules config. **Verified by** component tests that each number shown is the config's, and
e2e in Chromium and WebKit at both sizes: Rules from the menu, Color adding its boxes and bonus.

**Capability:** `APP-SHELL` (`BUILD-PLAN.md` §4)  ·  **Governing sections:** `GAME-DESIGN.md` §1–7 /
`UI.md` 1j, 1k, 1h / D-052

## Not in this step

- An interactive tutorial.

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `app/src/menu/rulesText.ts` | Entity | The screen's lines for a rule set, their numbers from its `RulesConfig`: the turn, the bonuses, the Joker; each box's example — fixed dice, its score from the engine's scoring | the only place a rule becomes words with numbers |
| `app/src/menu/Rules.svelte` | Boundary (view) | The switch, the sections, the scorecard by `boxName` / `boxHint` (the card's own hints) | a phone: one column; full screen: two |
| `app/src/navigation.ts` | Entity | A `rules` screen with the rule set shown | |
| `app/src/menu/MainMenu.svelte` | Boundary (view) | Rules enabled; the menu has no "soon" left | `Soon.svelte` may go unused |
| `app/src/strings/en.ts` | — | The lines' templates, `{points}` and the like filled from the config | |

## Seams

None new: the config is the engine's; the page is Playwright's.

## Decisions

- **The scorecard's words are the card's own** (`boxHint`): the same text in the match and in the
  rules, one place to change.
- **An example's score is scored, not written** (D-052): the engine's `ScoringController` on the
  example's dice and an empty card; a test asserts each example fits its box (scores above 0).
- **The dice drawn by the match's own `Die`**, small: the colors and their symbols as in play (P-2).

## Open questions

- None — the sketches' review may add some.
