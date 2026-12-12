# 021-pwa — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The game installs and plays offline: a manifest with our icon (from the logo), a service worker that
caches the whole app on the first visit, an "Install" item in the main menu where the browser can
install (`beforeinstallprompt`) and a picture of the steps on an iPhone, where it cannot; a new
version is offered on the main menu only, never in a match. **Verified by** e2e in Chromium and
WebKit: after a first visit, with the network off, the game opens, a Battle's bot decides in its
worker and a match plays to its end; the manifest and its icons are served as the plan says.
The install and update items by integration tests over fake sources (a browser test cannot raise
`beforeinstallprompt` or publish a new version).

**Capability:** `APP-SHELL` (`BUILD-PLAN.md` §4)  ·  **Governing sections:** `BUILD-PLAN.md`
§3.3–3.4 / `UI.md` §2 / D-001, D-022, D-041, D-043, D-045

## Not in this step

- **Saving a match** (`SAVE`, IndexedDB and `storage.persist()`): its own capability.
- **The game's path on our website and the deploy** (`BUILD-PLAN.md` §7): the build stays
  path-free (a relative base, `start_url` and `scope` `./`), so any path works.
- **Real Safari and the iOS home screen**: checked by hand on the Mac (`BUILD-PLAN.md` §5), not in
  Playwright.

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `app/vite.config.ts` | Boundary (build) | `vite-plugin-pwa`: the manifest, Workbox precaching every built file (the bot's worker, the fonts, the portraits), the worker registered by our code, off in dev | `registerType: 'prompt'` — we decide when to reload |
| `app/public/icons/*`, `app/scripts/icons.ts` | Boundary (build) | The icon from one SVG source: 192, 512, 512 maskable, 180 for iOS, an SVG favicon — written once by a script that renders the SVG in Playwright's Chromium | no new image dependency; the PNGs are committed |
| `app/src/pwa/offers.ts` | Entity | What the main menu offers: install by the browser's prompt, install by the iPhone's steps, or nothing (installed, or no way); and whether a new version is ready | pure: from the facts the sources report |
| `app/src/pwa/sources.ts` | Boundary | The browser's facts: `beforeinstallprompt` held for later, `appinstalled`, standalone display, an iPhone/iPad Safari; the service worker's "new version ready" and "apply it" (`virtual:pwa-register`) | the only place these APIs appear; interfaces `InstallSource`, `UpdateSource` |
| `app/src/menu/MainMenu.svelte` | Boundary (view) | The Install item and the update notice, as the sketches show | |
| `app/src/menu/InstallSteps.svelte` | Boundary (view) | The iPhone's steps, a modal `<dialog>` like the leave question | |
| `app/src/main.ts` | composition root | Registers the worker, builds the sources, hands them to `App` | |
| `app/src/strings/en.ts` | Entity (data) | The new texts | D-001 |

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| installing | `InstallSource` | a fake: can prompt or not, iPhone or not, installed or not; records `prompt()` | the menu's Install item, the iPhone steps, the item gone once installed |
| updating | `UpdateSource` | a fake that reports a new version and records `apply()` | the notice on the menu only, never in a match; Restart applies it |
| the network | the browser | Playwright's `context.setOffline(true)` after the worker controls the page | the offline gate |

## Decisions

- **D-045** (new): the PWA in one step with its screens (the user's); the icon from the logo's
  coloured dice (the user's); a new version offered on the main menu only; the Install item only
  where it can do something.
- **The service worker is registered by our code** (`injectRegister: false`), so the update's offer
  is ours to place (`BUILD-PLAN.md` §3.3: between matches, never mid-turn).
- **Icons rendered by Playwright** from one SVG, at build-time of the icons, not of the app: the PNGs
  are files in the repository, made again only when the SVG changes.
