# 031-menu-credits — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code. The
user's request, 2026-12-15 (D-061).

## Goal

The main menu says that the game is open source, with a link to its repository, and that Robust
Agile supports it, with a link to its site; the README says the second too. Verified in jsdom (both
links on the menu, their addresses, opening outside the game) and in Chromium and WebKit (the line
shown on a phone and on full screen, nothing pushed out of the menus' fit at 655 px high, D-039).

**Capability:** `APP-SHELL` (`BUILD-PLAN.md` §4)  ·  **Governing sections:** `UI.md` §2.1 (1), §2.2
(1); D-041, D-057, D-061

## Not in this step

The same line in Settings → About (the user asked for the main menu); a Robust Agile logo; the
Russian strings (D-032).

## The behaviour

- Two cards under the menu's items, in their style but a size down, an orange icon each: **Open
  source** / on GitHub (`</>`) and Supported by / **Robust Agile** (a heart). Each is a link named in
  full — "Open source on GitHub", "Supported by Robust Agile". First drawn as one quiet line at the
  foot; the user could hardly find it, so cards (2026-12-15).
- *Open source on GitHub* → https://github.com/nikolaygekht/yacht5dice; *Supported by Robust Agile*
  → https://robustagile.com/. Both open in a new tab (`target="_blank"`, `rel="noopener"`) — in the
  installed app, the browser — so the game is never navigated away from.
- A phone: after the items (and Install, when offered), above the strip of portraits. Full screen:
  the same place in the left column.
- Offline the links simply do not load in their tab; the game is untouched.

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `app/src/menu/MainMenu.svelte` | Boundary | Shows the line and its two links | the addresses as constants beside it |
| `app/src/strings/en.ts` | — | The line's words: the two links' texts, the separator | D-001 |

## Public surface

No new export; the menu's props unchanged.

## Seams

None new: the links are plain anchors; the tests read their `href`, `target` and `rel`.

## Decisions

- **Links, not buttons**: they leave the game, and a link says so (a new tab, the browser's own
  affordances). Rejected: *a screen of its own* — two lines do not need one.
- **Cards under the items**, a size down from them: seen at once, still below what the menu is for.
  Rejected: *a quiet line at the foot* — built first, the user did not see it; *beside the logo* — it
  would compete with the title and New game.

## Open questions

None.
