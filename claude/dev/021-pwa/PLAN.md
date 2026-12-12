# 021-pwa — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (Node) | `offers`: the browser's prompt held → Install by prompt; an iPhone's Safari, or an iPad's (it says "Macintosh", with touch points), not installed → Install by steps; installed (standalone, or `appinstalled`) → none; neither → none; a new version ready → the notice | the rule |
| 2 Component (jsdom) | The main menu with fake sources: Install opens the browser's prompt (recorded), or the iPhone steps' dialog (Esc and its button close it); the item gone once installed; the update notice on the menu, Restart applies it; in a match no notice, back on the menu it shows | the wiring |
| 4 Acceptance (Playwright) | `pwa.spec.ts`, Chromium and WebKit at both sizes: the manifest served with name, `start_url`, `scope`, `display`, the icons 192/512/maskable, each icon an image of its size; after the first visit and the worker in control, offline: the page reloads, an address with a match in it (`?opponent=margo&seed=…`, D-041) opens through the navigation fallback, a solo match and a Battle (the bot in its worker) play to the end, the fonts load, no request failed. The menu fits at 390×844 and 960×655 with the Install item (a synthetic `beforeinstallprompt`) and the update notice. Break-the-code: the bot's worker or a font left out of the precache turns the offline test red | the real worker, the real cache |

## Steps

| # | Step | Verify by |
|---|---|---|
| 1 | **The sketches.** App icon board; the main menu with Install and the update notice (phone, full screen); the iPhone steps (phone). `UI.md`; the canvas republished | the user's review |
| 2 | **The icons.** The SVG source; a script in the `e2e` workspace (it has Playwright) renders the PNGs: 192, 512, 512 maskable (the dice within the middle 80%), 180 opaque for iOS with its `<link rel="apple-touch-icon">` in `index.html` | the e2e's icon sizes |
| 3 | **The manifest and the worker.** `vite-plugin-pwa`; the precache's patterns take the fonts, the images and the bot's worker (Workbox takes only js, css and html by default); `virtual:pwa-register` imported only in `main.ts`, with `vite-plugin-pwa/client`'s types | `pwa.spec.ts` offline red first (no worker), then green; the build's warnings read |
| 4 | **What the menu offers.** `offers.ts`, `sources.ts` | layer 1 red first |
| 5 | **The screens.** Install item, iPhone steps, update notice; the strings | layer 2 |
| 6 | **Close.** `npm run verify`; the user installs it by hand — from `npm run build` and `npm run preview`, not the dev server (no worker in dev); a phone over the local network needs https, as R2's bench (D-031); `SUMMARY.md`, README, `BUILD-PLAN.md` §4 | the gate |

## Gate

`npm run verify` with `pwa.spec.ts` in Chromium and WebKit.

## Risks

- **Playwright's WebKit on Windows and service workers.** Probed before the design closed: both
  engines register a worker, are controlled after a reload, and serve the page from its cache
  offline. Real Safari and the home screen stay a check by hand on the Mac.
- **The bot's worker offline.** The worker's script must be in the precache; the offline Battle
  fails if not.
- **An old worker keeps an old build** in tests: each test gets a fresh browser context.
