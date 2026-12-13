# 024-match-feedback — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written with the user's findings in
hand (their play of 023, 2026-12-13); the changes are small and the user set each one.

## Goal

Four findings from the user's play, fixed (D-049): on full screen one button for Roll and Score; a
bot's first roll held two beats; a window too low for the middle column scrolls the page, nothing on
the dice and the card beside them to the bottom; an opponent's tiers a line each on the menu.
**Verified by** unit and component tests for the choice and the beats, and e2e at 1400×315 and
1400×560 in Chromium and WebKit.

**Capability:** `APP-MATCH` (`BUILD-PLAN.md` §4)  ·  **Governing sections:** `UI.md` §2.2 / D-023,
D-028, D-039, D-049

## Not in this step

- The phone's panes (P-1): Roll on the dice, the confirm under the card — unchanged.
- `pwa.spec.ts`'s flaky offline test (021's): the user's to decide.

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `app/src/match/selection.ts` | Entity | The chosen box tapped again is unchosen; a die held or released unchooses it | the card stays in view on a phone |
| `app/src/match/DiceTray.svelte` | Boundary (view) | The tray's button: Score while a box is chosen, else Roll; "Pick a box to score" on full screen with no rolls left | a box is only chosen beside the dice on full screen |
| `app/src/match/MatchScreen.svelte` | Boundary (view) | The confirm under the card on a phone only; on full screen the first row grows to the middle column, the card pane spans the rows, `contain: size` | |
| `app/src/match/BotTurnPlayer.ts` | Controller | The first roll held one beat more | |
| `app/src/menu/MainMenu.svelte` | Boundary (view) | The tiers a line each (`tier.of`) | |

## Seams

As before: the pace (`ManualPace`) for the beats; Playwright's viewport for the low window.

## Decisions

- **The tray's button does the confirm's work** on full screen; the phone's confirm is hidden there
  by CSS (`phone-only`), so the DOM of a component test holds both — tests take the first.
- **Unchoosing keeps the focus on the card**, so a phone stays on its card pane.

## Open questions

- None.
