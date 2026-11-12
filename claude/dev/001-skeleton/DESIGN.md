# 001-skeleton — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

An empty app with all of its infrastructure: from a clean clone, one command — `npm run verify` —
type-checks, lints, runs the unit and the integration tests, builds the app into a static site, and
runs the end-to-end tests against **that built site** in Chromium and WebKit at both reference
sizes. The step is done when that command passes, and each of its parts has been seen to fail when
the thing it guards is broken (§Acceptance).

The app itself shows one screen with the game's name. Nothing of the game exists yet; what exists
is the road every later step drives on: build, local run, three test projects, and the guards that
keep `engine` pure.

**Capability:** `APP-SHELL` (`BUILD-PLAN.md` §4) — its build-and-test half; the PWA half (manifest,
service worker, install, offline) is a later step. On close, status becomes *in progress*.
**Governing sections:** `CLAUDE.md` §Technology stack and §Ground rules; `BUILD-PLAN.md` §3.1,
§3.4; `DEV_APPROACH.md` §4; D-001, D-002, D-004, D-008.

## Not in this step

| Deferred | To |
|---|---|
| Any rule, die, score or bot | `RULES` and later |
| PWA: `vite-plugin-pwa`, manifest, icons, service worker, install, offline | a later `APP-SHELL` step |
| `sim` workspace | `SIM` — created when there is something to simulate |
| Web Worker for the bot | `BOT-CORE` |
| `fake-indexeddb`, storage | `SAVE` |
| StrykerJS — nothing here has logic to mutate | the first step with logic (`RULES`); configured there |
| Deployment to our website, its path (`BUILD-PLAN.md` §7 q.1), caching headers | when §7 q.1 is answered |
| Continuous integration | not asked for; `npm run verify` is run locally |
| Real Safari / iOS over SSH (D-008) | the PWA step, where installation is what is being checked |
| Visual design, layouts beyond "the page renders at both sizes" | `APP-MATCH` |

## Repository layout

```
package.json          npm workspaces: engine, app, e2e; the scripts below
tsconfig.base.json    strict compiler settings every workspace extends
eslint.config.js      one flat config for the repository; engine purity rules (§Guards)
vitest.config.ts      two Vitest projects: unit, integration
engine/               @yacht/engine — pure TypeScript, no dependencies
  src/                  production code only
  test/unit/            unit tests, mirroring src/
app/                  @yacht/app — Vite + Svelte 5; depends on @yacht/engine
  src/                  production code only
  test/unit/            unit tests, mirroring src/
  test/integration/     integration tests, mirroring src/
e2e/                  @yacht/e2e — Playwright; depends on nothing in the repository
  tests/
```

`src/` holds only what ships. A workspace gets `test/integration/` when it first has something to
test there — `engine` will, once it has controllers.

### Scripts (root `package.json`)

| Script | Does |
|---|---|
| `dev` | Vite dev server for `app`, with hot reload |
| `build` | `app` → static site in `app/dist/` |
| `preview` | serves `app/dist/` as a plain static site |
| `typecheck` | `tsc --noEmit` for `engine` and `e2e`, `svelte-check` for `app` |
| `lint` | ESLint over the repository, warnings are errors |
| `test:unit` | Vitest project `unit` |
| `test:integration` | Vitest project `integration` |
| `test:e2e` | builds, then runs Playwright against the built site |
| `coverage` | `unit` + `integration` with v8 coverage |
| `verify` | **the gate**: `typecheck`, `lint`, `test:unit`, `test:integration`, `test:e2e` — stops at the first failure |

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `engine/src/index.ts` | — | The package's public surface | re-exports only |
| `engine/src/version.ts` | Entity | **Scaffolding.** `version()` — the engine's version as a string literal; the one pure export that proves `engine` is reachable from the unit tests, the app, its build and both browser engines | temporary: the first step with a real engine module keeps it only if something needs it |
| `app/src/strings/en.ts` | Entity | The English string table (D-001) | pure data; keys are a closed union, so a missing key is a compile error |
| `app/src/strings/index.ts` | Entity | `t(key)` — the text for a key | pure; the place a language is later chosen |
| `app/src/App.svelte` | Boundary | Renders the start screen: the game's name as the page heading and the document title | no logic; text only through `t()` |
| `app/src/main.ts` | Boundary | Composition root: mounts `App` into the page | the only place the app touches `document` at start |
| `app/index.html` | Boundary | The page shell; sets the viewport for the phone layout | |

The string table sits in `app/`, not `engine/`: it is interface content, not a game entity, and the
engine never shows text.

## Public surface

- `@yacht/engine`: `version()` only.
- `app`: nothing; it is an application, not a library.
- The page exposes to the end-to-end tests only what a player sees — the heading — plus one
  scaffolding attribute set from `version()` (`data-engine-version` on the root element), which
  proves the engine's code reached the bundle and ran in the browser. It goes with `version()`.

## Test projects

The user's three projects map onto the pyramid of `DEV_APPROACH.md` §4:

| Project | Where the tests are | Environment | Pyramid layer | Pilot test in this step |
|---|---|---|---|---|
| `unit` (Vitest) | `*/test/unit/**/*.test.ts` | **Node**, no DOM | 1 | `version()` is `0.1.0`; `t('app.title')` is *Yacht Dice Game* (D-004) |
| `integration` (Vitest) | `*/test/integration/**/*.test.ts` | jsdom, `@testing-library/svelte` | 2 and 3 | `App` rendered in isolation shows the heading *Yacht Dice Game* |
| `e2e` (Playwright workspace) | `e2e/tests/` | the built site, Chromium and WebKit | 4 (the app half) | the page loads from a sub-path with no failed request and no console error; heading and title are the game's name; `data-engine-version` is `0.1.0` |

`e2e` runs four Playwright projects: {Chromium, WebKit} × {phone 390×844, full screen 1440×900}
(D-002, D-008).

## Guards

Mechanical checks that hold the ground rules from the first line of code:

- **The engine is pure** (`CLAUDE.md`):
  - `engine/tsconfig.json` has `lib: ["ES2022"]` and `types: []` — `document`, `window`, `Worker`
    and Node's `process` / `fs` are compile errors;
  - ESLint in `engine/src/**` forbids `Math.random`, `Date`, `performance`, `crypto`, timers,
    `globalThis` (the back door to all of them) and imports of `node:*`;
  - `engine/package.json` has no `dependencies`.
- **Strict, unsilenced** (`DEV_APPROACH.md` §3.4): `strict` everywhere; ESLint `--max-warnings 0`;
  `@ts-ignore`, `@ts-expect-error` without a reason, explicit `any` and non-null `!` are lint errors.
- **Text through the table** (D-001): `App.svelte` holds no literal interface text — the
  integration test asserts the heading's text, and the unit test asserts the table's value.

## Seams

None this step. There is no boundary the tests need to control: no storage, no clock, no seed, no
worker. The one controlled input is **where the built site is served from** — the end-to-end
tests serve it from a sub-path (e.g. `/games/yacht/`), not the root, because our website's path is
still open (`BUILD-PLAN.md` §3.4, §7).

## Decisions

- **Tests in a `test/` folder beside `src/`, split into Vitest projects by folder** (D-009). `src/`
  holds only what ships. Tests import the modules they test by relative path (`../../src/…`), so
  nothing is exported for the tests' sake. Each workspace's `tsconfig.json` includes `test/` for
  type-checking; the Vite build only follows imports from `main.ts`, so tests never reach the
  bundle.
- **"Integration" is the name of layers 2 and 3.** The pyramid's *component* and *fault injection*
  layers both run in Vitest with in-memory fakes; one project holds both (`DEV_APPROACH.md` §4
  Mechanics).
- **End-to-end is its own workspace** with its own `package.json`: Playwright and its browsers stay
  out of `app`'s dependencies, and `e2e` imports nothing from the code it tests — it sees only the
  served site, as a player would.
- **End-to-end runs against the build, not the dev server.** What we publish is `app/dist/`; testing
  the dev server would prove a different program. The dev server is checked once by hand per
  sub-step, not by the gate.
- **The build uses a relative base** (`base: './'`), so `app/dist/` works under whatever path the
  website gives it; the sub-path in the end-to-end tests holds this. When `BUILD-PLAN.md` §7 q.1 is
  answered and the service worker arrives, the PWA step revisits it — a worker's scope needs the
  real path.
- **`svelte-check`, `jsdom` and `typescript-eslint` / `eslint-plugin-svelte` join the stack** —
  the tools the listed ones need to type-check `.svelte` files, render components under Vitest and
  lint both languages. `CLAUDE.md` §Technology stack is updated when the step executes.
- **Ready for localization, not localized.** One language, `en`, and no language choice — which
  languages and when is open (`DECISIONS.md`, open question 2). What makes a second language a pure
  addition: every interface text goes through `t()`; the keys are the closed union of `en`'s keys;
  a new language is a file typed as *all of those keys* — a missing translation is a compile error —
  and `t()` is the one place that picks the table. Nothing that calls `t()` changes.
- **Node `>=22`** in `engines`, matching the installed LTS (22.22).
- **Package names are `@yacht/*`** — never the reference game's name (D-005).

## Acceptance

What must be true when the step closes, and the check that proves each. Everything except the
dev-server row is part of `npm run verify`.

| # | Promise | Proved by |
|---|---|---|
| A1 | A clean clone installs reproducibly | `npm ci` with the committed lockfile, then `npx playwright install chromium webkit`, on a fresh clone in a temporary folder |
| A2 | The code type-checks under `strict` | `npm run typecheck` |
| A3 | The code lints clean, warnings as errors | `npm run lint` |
| A4 | Unit tests run in Node, without a DOM | `npm run test:unit` — passes, and `unit`'s environment is `node` |
| A5 | Integration tests render Svelte components without a browser | `npm run test:integration` |
| A6 | The app builds into a self-contained static site | `npm run build` → `app/dist/index.html` plus hashed assets, no absolute asset URLs; the e2e run below loads it |
| A7 | The built site works from a sub-path in both engines at both sizes | `npm run test:e2e` — four Playwright projects pass |
| A8 | The app runs locally for development | `npm run dev`, page opens, an edit to `App.svelte` hot-reloads — **by hand**, recorded in `STATE.md` |
| A9 | Coverage can be measured | `npm run coverage` produces a v8 report |

### Proving the gate: break it and watch it fail

`DEV_APPROACH.md` §4: a gate that has never failed is decorative. Before the step closes, each break
below is made on a committed tree, and **only the named check** must go red:

| Break | Must fail | Must not fail |
|---|---|---|
| `Math.random()` in `engine/src/version.ts` | lint | — |
| `document.title` in `engine/src/version.ts` | typecheck | — |
| a type error in `App.svelte` | typecheck (`svelte-check`) | — |
| `version()` returns a different value | unit, e2e (`data-engine-version`) | integration |
| the heading in `App.svelte` drops `t()` for other text | integration, e2e | unit |
| `main.ts` throws before mounting | e2e only | unit, integration |
| `base: '/'` in the Vite config | e2e only (assets 404 under the sub-path) | unit, integration |
| a test in `app/test/unit/` touches `document` | unit (no DOM in Node) | integration |

The last two rows matter most: they are what only the end-to-end project and only the Node
environment can catch, and they are why there are three projects rather than one.

## Open questions

1. ~~**The pilot export.**~~ Answered: a temporary `version()` in `engine` (§Modules). Starting
   `RULES` here with the die type was rejected as scope creep. The `sim` workspace stays deferred.
2. ~~**A guard for the reference game's name.**~~ Answered: no automated check — the rule in
   `CLAUDE.md` is enough, and a check would only spell the word out in the repository.
3. ~~**Where unit and integration tests live.**~~ Answered: in `test/unit/` and
   `test/integration/` beside `src/` (D-009).
