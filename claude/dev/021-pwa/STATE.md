# 021-pwa — state

Live during phase 6 only. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and
decisions to [`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** —

## Done so far

- [x] step 1 — the sketches and the canvas republished (version `1797097603-fe75`): App icon
  (`AppIcon.dc.html`), Phone 1b (`MainInstall.dc.html`), Phone 1c (`InstallSteps.dc.html`), Full
  screen 1b (`DeskMenuInstall.dc.html`); `UI.md` §2.1, §2.2, §2.4. Before the design closed:
  Playwright's Chromium and WebKit on Windows both run a service worker and serve the page from its
  cache offline (a probe in the scratchpad). Reviewed by the user: the icon and the logic as drawn
- [x] step 2 — `app/public/icons/icon.svg` and `maskable.svg`; `e2e/scripts/icons.ts` (`npm run icons
  --workspace=@yacht/e2e`) renders 192, 512, maskable 512 and the iPhone's 180 — the plain icon
  made full bleed, since iOS only rounds the corners (the maskable one left its dice too small)
- [x] step 3 — `vite-plugin-pwa` 2.0 (+ `workbox-window`): the manifest, the precache of every built
  file (52 entries, 914 KiB: the fonts' woff2, the icons, the bot's worker), the navigation fallback;
  the worker registered by our code. `pwa.spec.ts` red before (no manifest, no worker), green after
  in Chromium and WebKit at both sizes. Break-the-code: the fonts out of the precache — red (the
  font fails offline); the bot's worker out — red (no worker: the page decided)
- [x] step 4 — `pwa/offers.ts` (`installOffer`, `isSafariOnAppleMobile`; the iPad as "Macintosh"
  with touch points), layer 1 red first; `pwa/sources.ts` (`browserInstall`, `workerUpdates`,
  `NO_INSTALL`, `NO_UPDATES`) — `virtual:pwa-register` stays in `main.ts`, handed in
- [x] step 5 — `MainMenu` (the notice above everything, Install under the items),
  `InstallSteps.svelte`, the strings; `App` holds the offers and passes them to the menu only.
  `Pwa.test.ts` (layer 2) red first, then green: the prompt, the steps' dialog, the item gone once
  installed, the notice on the menu and never in a match. e2e: the menu with Install fits at 390×844
  and 960×655. By eye, in a scratch run of the built app: a real new version (a changed `sw.js`)
  brings the notice, Restart loads it and the notice is gone; the menu at 390 and 1440 and the
  iPhone's steps as sketched
- [x] step 6 — `npm run verify` green (unit 652, integration 261, e2e 92 + 28 skipped by design).
  The user installed and played it locally from the built site (2026-12-12): it works

## Deviations from the plan

- **"Install on iPhone or iPad"**, not "on iPhone": the steps show on an iPad's Safari too. The
  sketch, its board's title and `UI.md` changed to match; the canvas republished.
- **The update notice's layout is not in the e2e**: a test browser cannot be handed a new version
  without rebuilding under a running server. It was checked in a scratch run (step 5) and its
  behaviour in `Pwa.test.ts`.
- **`npm audit`**: `vite-plugin-pwa` brings `workbox-build`, which brings `glob` 11 (moderate:
  `ignore` patterns and an abort signal) — build-time only, over our own files. Not fixed: `npm
  audit fix --force` would go back to `vite-plugin-pwa` 1.1. The critical `cross-spawn` was there
  before (eslint, stryker).
