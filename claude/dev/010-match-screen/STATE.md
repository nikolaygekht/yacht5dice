# 010-match-screen — state

Live during phase 6 only. Short, current, and deleted-by-replacement rather than appended to
forever. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and decisions to
[`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done — the gate passes (2026-11-24); `SUMMARY.md` written
**Current sub-step:** —

## Done so far

- [x] step 1 — the end screen on the canvas (`End`, `DeskEnd`, versions 22–25), reviewed: the whole card on the phone too, Enter plays again (D-025)
- [x] step 2 — `launch`, `seed`, `matchView`, `selection`, box names; layer 1 green
- [x] step 3 — `MatchSession`: a scripted Classic match to 418 and a Color match to 135, by hand; play again; same seed, same dice
- [x] step 4 — the screen by pointer, both layouts, fonts; looked at in Chromium at both sizes (screenshots)
- [x] step 5 — the keyboard (D-026), with step 4
- [x] step 6 — `e2e/tests/match.spec.ts`; break-the-code checks; `npm run verify` passes (unit 440, integration 144, e2e 26 + 6 skipped by design)

## Measurements

- **Coverage** (unit + integration, `app/src/**`): lines 100% in every module but `main.ts` (the
  composition root, run by e2e only). Branches 89% overall; the gaps: `?? null` fallbacks that
  cannot be reached, the throw for a match with no seat, and in jsdom the ends not played there —
  Color's end and an earned upper bonus on the player panel (both reached by e2e).
- **Break-the-code checks**, each from a copy aside, restored and checked by `md5sum`:
  - `matchView` shows score + 1 in an open box → 9 red (layer 1 view, layer 2 screen);
  - Enter / confirm writes a box that cannot be written → 1 red (layer 1 `selection`); the screen
    never offers such a box, so layer 3 cannot see it;
  - a tap on a box writes without the confirm → 5 red (layer 1, layer 2);
  - the phone never shows the card pane → the 4 phone e2e matches red, the desktop ones green;
  - the card's grand total leaves out the Yacht bonuses → **nothing red** at first (the seeded
    e2e matches roll no bonus Yacht); a layer 2 test of a Joker Yacht (+100, grand 180) added —
    now exactly it goes red;
  - the card does not follow the keyboard's choice → 1 red in jsdom, and the e2e check in a
    1440×640 window red in Chromium and WebKit.
- **Mutation testing**: not run in this step (D-018 — periodically).

## Notes for the next session

—

## Deviations from the plan

- Steps 4 and 5 done together: the keyboard's wiring is a dozen lines of `App`.
- `main.ts`, not `App.svelte`, is the composition root: `App` takes the session as a prop, which is
  the seam the component tests use (`DESIGN.md` updated).
- The confirm moved out of the card into `ConfirmScore`, under the tray on full screen (as in
  `DeskGame`): with it inside the card, Color's card did not fit 900 px. `chosenBox` moved into
  `selection.ts`, shared by the card and the confirm.
- The bonuses are rows of their own on the card during play too, not only at the end (D-025's
  end card, kept the same throughout).
- After the user played it by hand: the keyboard is D-026 (Space holds, Enter rolls and writes,
  ↓ / ↑ to the card and back), replacing D-024; `selection`, its tests and the e2e keyboard match
  redone. And the card follows the choice: the chosen row is scrolled into sight (the card's
  column on full screen, the page on a phone, with room for the confirm).

## Blockers

—
