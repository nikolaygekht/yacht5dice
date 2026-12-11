# 015-menus — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The game opens on its main menu. A person chooses a new game there (a mode, the rules, and for a
Battle an opponent), plays it, and comes back to the menu: from the end, or mid-match after a
question. This works on a phone and on full screen (P-4, D-041).
**Verified by** e2e in Chromium and WebKit at 390×844 and 1440×900. From a bare address it walks
the menu to a match's end twice, once solo in Color and once in a Battle against Margo in Classic,
and goes back to the menu from the end. It leaves a match mid-way by Menu and by Esc, the question
answered both ways. At 960×655 and 959×655 the new game's Start can be reached and nothing scrolls
sideways.

**Capability:** `APP-MATCH` (`BUILD-PLAN.md` §4), D-040's 015  ·  **Governing sections:**
`GAME-DESIGN.md` §7.1–7.2, §9 (the roster, the tiers) / `UI.md` §2 / D-002, D-025, D-026, D-035,
D-039, D-040, D-041

## Not in this step

- **Duplicate and Free game for several seats** — 016 (D-040). Here they are shown disabled.
- **Continue game, High scores, Opponents, Rules, Settings** — shown disabled (D-041). Continue
  and High scores come with `SAVE`. The others are not scheduled yet.
- **The browser's Back button.** The screens are not in the history: Back leaves the page, as it
  does now.
- **Remembering the last choice.** The new game opens on its defaults every time (`SAVE`).
- **The characters' lines** (D-035).
- **The PWA** — 017.

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `app/src/menu/setup.ts` | Entity | A new game's choice (mode, rules, opponent), its defaults, the line-up it makes | pure; the defaults are Battle, Classic, Timmy (the roster's first) |
| `app/src/menu/opponents.ts` | Entity | The opponents as the menus show them: id, tier under the given rules | pure; the tier is the engine roster's `tier[rules]` |
| `app/src/navigation.ts` | Entity | Which screen is shown and the moves between them: menu, new game (its step on a phone), match, the leave question | pure state machine; the match itself is not in it |
| `app/src/launch.ts` | Entity | The address: a match named by `rules`, `seed` or `opponent`, otherwise the menu; `debug` | changed |
| `app/src/match/MatchSession.ts` | Controller | `close()`: a match left stops, so no bot turn of it plays on and no decision of it is shown | changed |
| `app/src/App.svelte` | Boundary | The screen of `navigation`, a session per match from the root's factory; D-026's keys only on the match screen with no question open | changed |
| `app/src/main.ts` | composition root | The worker and the decider once; the factory that starts a session from a setup; the first screen from the address | changed |
| `app/src/menu/MainMenu.svelte` | Boundary (view) | The logo, New game, the disabled items, the opponents with their tiers | new |
| `app/src/menu/NewGame.svelte` | Boundary (view) | Mode, rules, then the opponent or the players; Start. One screen on full screen, two steps on a phone (by CSS, as the match's panes) | new |
| `app/src/menu/OpponentChoice.svelte` | Boundary (view) | The chosen opponent's card (portrait, name, description, tiers) and the seven to choose from | new; reuses `Portrait` |
| `app/src/match/LeaveMatch.svelte` | Boundary (view) | The question, a native modal `<dialog>`: Stay (focused) and Leave | new |
| `app/src/menu/Logo.svelte`, `Soon.svelte` | Boundary (view) | The five dice of the logo; the "soon" mark | new, small |
| `app/test/support/dialog.ts`, `app.ts` | test support | `showModal()` and `close()` for jsdom; App opened straight on a test's session | new |
| `app/src/match/MatchScreen.svelte`, `MatchEnd.svelte` | Boundary (view) | Menu in the header; Menu beside Play again at the end | changed |
| `app/src/strings/en.ts` | Entity (data) | The menus' texts, the modes', the tiers', the characters' descriptions | changed |

## Public surface

- `setup.ts`: `Setup`, `MenuMode`, `DEFAULT_SETUP`, `MODES` (each with `available`),
  `isAvailable(mode)`, `lineUpOf(setup)`.
- `opponents.ts`: `opponentCards(rules)`, giving `{ id, tier }` in roster order; `tierOf(id, rules)`.
- `navigation.ts`: `Screen` (`menu`, `newGame` with its `step`, `match` with `leaving`), `MENU`, and
  the moves `newGame`, `chooseMode`, `chooseRules`, `chooseOpponent`, `next`, `back`, `start`,
  `matchOf`, `menu`, `stay`, `leave`.
- `selection.ts`: a `Step` may carry `menu: true` — Esc asked for the menu.
- `strings`: `modeName` takes every menu mode; `roleOf(id)`, `tierName(tier)`.
- `launch.ts`: `Launch` gains `start: 'menu' | 'match'`.
- `MatchSession.close()`.

`lineUp.ts`'s `lineUpFor` stays for the address. `ModeName` stays `freeGame | battle` until 016.

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| starting a match | `(setup) => MatchSession` from `main.ts` | a factory over `LocalDecider` and a fake pace | `App` from the menu to a match in jsdom |
| the bot's answers | `Decider` | a deferred one the test resolves after `close()` | a left match shows and asks nothing more |
| the pace | `Pace` | a manual one | leaving mid bot-turn |
| the viewport | Playwright | `test.use({ viewport })` | 960×655, 959×655 |

## Decisions

- **A session per match, closed when left.** The root builds one worker and one decider, and each
  match gets a new `MatchSession`. `close()` marks the session's match as no longer live and ends
  the current beat. A bot turn under way then stops at its next `live()` check, asks the decider
  nothing more and tells no one. A decision already asked for is answered and dropped. Rejected:
  *one session restarted with a new setup*. The setup is read-only by design, and "again" already
  covers the same setup.
- **One new-game component, two layouts by CSS**, as the match's panes (D-023): on a phone
  `data-step` shows mode and rules or the opponent. On full screen both show and Next is hidden. The
  choice is the same state either way.
- **Native controls.** The modes, the rules and the opponents are radio groups (`fieldset`,
  `legend`, `input type=radio` styled as cards), so the arrows, Tab and screen readers work without
  our code (D-041). The disabled items are `disabled` buttons with "soon" in their accessible name.
- **The question is a native modal `<dialog>`**, opened by `showModal()`. Its Esc is the
  browser's (it stays), `autofocus` is on Stay, and the browser returns focus. `App`'s window keys
  stand down while it is open. The answer is told at once, by the button's click or by `cancel` for
  Esc, not on `close`: Chromium fires `close` a task later, so a key pressed in between found the
  question still open, and a late `close` could cancel the question asked anew (found by e2e).
- **Free game in 015 is solo.** The players list shows You and a disabled "+ Add player".

- **An opponent on the main menu** opens the new game as a Battle against them (D-041).

## Open questions

None. The sketches' review (PLAN step 1) settled Quit (dropped), Continue (a disabled item) and the
main menu's opponents (they open the new game), D-041.
