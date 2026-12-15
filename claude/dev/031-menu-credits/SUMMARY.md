# 031-menu-credits — summary

**Done 2026-12-15.** Under the main menu's items, two cards — *Open source* on GitHub and Supported
by *Robust Agile* — each a link opening in a new tab (D-061), the same place on a phone and on full
screen. The README says the game is open source and supported by
Robust Agile, with the link.

- **Sketches** `Main.dc.html`, `DeskMenu.dc.html` and `UI.md` §2.1, §2.2 updated; the canvas
  republished.
- **Code**: two strings, the line and its two addresses in `MainMenu.svelte`.
- **Tests**: `Menus.test.ts` — both links, their addresses, a new tab, `noopener`; `menu.spec.ts` —
  the line shown on a phone and on full screen in Chromium and WebKit, nothing pushed sideways; the
  fit at 655 px high unchanged.

**Gate.** `npm run verify` green: unit 792, integration 328, e2e 148.

**Deviations from the plan.** The design's quiet line at the foot was built first; the user, looking
at it locally, could hardly find it — redrawn as two cards under the items, sketches and canvas
again, `DESIGN.md` and D-061 updated (not yet committed, so rewritten rather than superseded).
