# 021-pwa — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`: unit 652, integration 261, e2e 92 + 28
skipped by design; `pwa.spec.ts` in Chromium and WebKit at both sizes)  ·  **Commits:** the one
commit named `021-pwa`
**Capability advanced:** `APP-SHELL` — done: the app installs and plays offline. Installed and played
by the user on a PC from the built site (2026-12-12); put on our website at
https://home.gekht.us/e/yacht/ (D-046) — there Chromium finds it installable and it plays offline; a
phone not yet tried; real Safari's Add to Home Screen installs it on an iPad (the user, 2026-12-13).

## What shipped

- **The rules** (D-045, the user's): the PWA in one step with its screens, sketched first; the icon
  from the logo. The Install item only where it can do something — the browser's own prompt
  (Chrome, Edge, Android) or the steps on an iPhone's or iPad's Safari — and gone once installed; a
  new version offered on the main menu only, never in a match (no `SAVE` yet: a reload mid-match
  would lose it).
- **Icons:** `app/public/icons/icon.svg` and `maskable.svg` — the logo's three coloured dice, five
  pips each, on the paper. `e2e/scripts/icons.ts` (`npm run icons --workspace=@yacht/e2e`) renders
  192, 512, maskable 512 and the iPhone's 180 in Playwright's Chromium; the PNGs are committed.
- **The manifest and the worker:** `vite-plugin-pwa` 2.0 — name "Yacht Dice Game", short name
  "Yacht Dice", `start_url` and `scope` `./` (the build stays path-free), standalone; Workbox
  precaches every built file (the woff2 fonts, the icons, the bot's worker — 52 entries, 914 KiB)
  with the navigation fallback, so an address naming a match opens offline. Registered by our own
  code, `registerType: 'prompt'`; none in dev.
- **Entities and boundaries:** `pwa/offers.ts` (`installOffer`, `isSafariOnAppleMobile`), `pwa/sources.ts`
  (`browserInstall` holding `beforeinstallprompt`, `workerUpdates` over `virtual:pwa-register`,
  which only `main.ts` imports). `App` passes the offers to the main menu only.
- **Screens:** the main menu's Install item and "A new version is ready" with Restart;
  `InstallSteps.svelte`, a modal dialog with the three steps and Safari's toolbar. Sketches: App
  icon, Phone 1b, Phone 1c, Full screen 1b; the canvas republished.
- **Tests:** unit — the offer for each case, the iPad as "Macintosh" with touch points. Integration —
  `Pwa.test.ts`: the prompt, the steps' dialog, the item gone once installed, the notice on the menu
  and never in a match. e2e — `pwa.spec.ts`: the manifest and its icons' sizes; offline after the
  first visit — the menu, an address with a match, a solo match and a Battle to the end, the font
  loading, no request failed; the menu with Install fitting at 390×844 and 960×655.

## Measurements

Break-the-code: the fonts left out of the precache turn the offline test red (the font fails); the
bot's worker left out turns it red (no worker — the page decided). A real update in a scratch run of
the built app: a changed `sw.js` brings the notice; Restart loads it and the notice is gone.

## Deviations from the design

- "Install on iPhone or iPad", not "on iPhone": the steps show on an iPad too.
- The iPhone's icon is the plain one made full bleed, not the maskable one: iOS only rounds the
  corners, and the maskable's dice were too small.
- The update notice's layout is checked by a scratch run, not by the e2e (a test browser cannot be
  handed a new version without rebuilding under a running server).
- `npm audit`: `workbox-build` brings `glob` 11 (moderate, build-time only, over our own files); not
  fixed — the fix would go back to `vite-plugin-pwa` 1.1.

## Left for later

- A phone, by hand, at https://home.gekht.us/e/yacht/ (an iPad's Safari installs it: 2026-12-13).
- `SAVE` — a match kept after every write, Continue game; then a new version could be offered
  between turns too.
