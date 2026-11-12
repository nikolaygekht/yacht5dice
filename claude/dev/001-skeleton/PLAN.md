# 001-skeleton — plan

Phases 3 and 5 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written after `DESIGN.md`, before code.

## Tests

| Layer | Tests | Catches what nothing below can |
|---|---|---|
| 1 Unit (`unit`, Node) | `engine/test/unit/version.test.ts`: `version()` is `"0.1.0"`. `app/test/unit/strings/index.test.ts`: `t('app.title')` is `"Yacht Dice Game"` | A wrong value in a pure module, with no DOM present — a module that reaches for `document` fails here |
| 2 Integration (`integration`, jsdom) | `app/test/integration/App.test.ts`: `App` rendered in isolation has a level-1 heading *Yacht Dice Game* | Svelte compiles and renders, and the component takes its text from the table — without a browser |
| 3 Fault injection | **None this step** — there is no hostile input: no saves, no storage, no worker | — |
| 4 Acceptance (`e2e`, Playwright) | `e2e/tests/start.spec.ts`, in Chromium and WebKit × 390×844 and 1440×900, against the **built** site served from `/games/yacht/`: the heading and the document title are *Yacht Dice Game*; `data-engine-version` is `0.1.0`; no request failed; no console error | That what we publish works: the build output, relative asset paths under a sub-path, `main.ts` mounting the app, both browser engines |

**Expected values.**
- *Yacht Dice Game* — the game's name, D-004.
- `0.1.0` — the engine version fixed in `DESIGN.md` §Modules; written down as a literal, not read
  back from the code.
- "No failed request, no console error" — an invariant of a working page.

## Steps

Each sub-step starts from a failing test where there is behaviour to test (`DEV_APPROACH.md` §4,
*Test first*). Tool versions: the latest stable release at the time of the sub-step, recorded in
the step's `STATE.md`.

| # | Step | Verify by |
|---|---|---|
| 1 | **Workspace and engine.** Root `package.json` (workspaces `engine`, `app`, `e2e`; `engines` Node ≥ 22), `tsconfig.base.json` (`strict`), `engine/` with `version()` and its `tsconfig.json` (`lib: ["ES2022"]`, `types: []`), `vitest.config.ts` with the `unit` project, scripts `typecheck`, `test:unit`, `coverage` | The unit test is seen red on a wrong value, then green; `npm run typecheck` passes; `document` in `engine/src` is a compile error |
| 2 | **Lint and the purity guards.** `eslint.config.js` with `typescript-eslint`; `--max-warnings 0`; in `engine/**`: no `Math.random`, `Date`, `performance`, `crypto`, timers, `node:*` imports; no `@ts-ignore`, explicit `any`, non-null `!` | `npm run lint` passes; `Math.random()` added to `engine/src/version.ts` makes it fail, and is removed |
| 3 | **The app.** `app/` with Vite + Svelte 5, `base: './'`; string table `en.ts` and `t()`; `App.svelte` (heading and, through `<svelte:head>`, the document title from `t()`; `data-engine-version` from `version()`); `main.ts` mounts `App`; `svelte-check` and `eslint-plugin-svelte` joined to `typecheck` and `lint`; scripts `dev`, `build`, `preview` | The `t()` unit test red, then green; `npm run build` writes `app/dist/` with no absolute asset URL; `npm run dev` opens the page and an edit hot-reloads (A8, by hand, noted in `STATE.md`) |
| 4 | **Integration project.** `integration` in `vitest.config.ts` with jsdom and `@testing-library/svelte`; the `App` test | The test is seen red (heading text expected but absent), then green; `npm run test:integration` runs only it; `npm run test:unit` still runs only unit tests |
| 5 | **End-to-end workspace.** `e2e/` with `@playwright/test`; `npx playwright install chromium webkit`; four projects; a web server that serves `app/dist/` from `/games/yacht/`; the start spec; script `test:e2e` (builds first) | `npm run test:e2e` passes in all four projects; with `base: '/'` it fails |
| 6 | **The gate and the docs.** Script `verify`; `CLAUDE.md` §Technology stack gets `svelte-check`, `jsdom`, `typescript-eslint`, `eslint-plugin-svelte` and a short list of the commands | `npm run verify` passes on a fresh clone in a temporary folder after `npm ci` and the browser install (A1) |
| 7 | **Prove the gate, close the step.** Make each break in `DESIGN.md` §Acceptance — before the commit, copying each file aside and restoring it with an `md5sum` check (`DEV_APPROACH.md` §4), since commits wait for the user — and confirm only the named checks go red. `SUMMARY.md`, `BUILD-PLAN.md` §4 (`APP-SHELL` → in progress), `claude/dev/README.md`, root `STATE.md` | Every row of the break table behaves as written; results recorded in `STATE.md` |

Coverage is run after each sub-step on the files it changed (`DEV_APPROACH.md` §4, *Measuring
it*). Mutation testing does not apply this step (`DESIGN.md` §Not in this step).

## Gate

On a fresh clone, after `npm ci` and `npx playwright install chromium webkit`:

```
npm run verify
```

exits 0. It runs `typecheck`, `lint`, `test:unit`, `test:integration`, `test:e2e`, stopping at the
first failure.

## Risks

| Risk | Cheapest early exposure |
|---|---|
| Svelte 5 under Vitest resolves its server build, so components cannot mount in jsdom (needs the `browser` resolve condition) — *happened; `svelteTesting()` from `@testing-library/svelte/vite` fixes it* | The first integration test, sub-step 4 |
| The app imports `@yacht/engine` as TypeScript source through the workspace link; `tsc`, `svelte-check`, Vite and Vitest must all resolve it the same way without a build of `engine` | Sub-step 3: import `version()` into the app before anything else is written, run `typecheck`, `build` and `test:unit` |
| Serving the build from a sub-path: if `vite preview` cannot serve `app/dist/` under `/games/yacht/`, the e2e web server becomes a small static server of our own in `e2e/` — *it can: `vite preview --base`* | Sub-step 5, before the spec is written |
| Playwright's WebKit on Windows differs from Chromium in a way that fails the start page | Sub-step 5 runs WebKit from the first spec, not after Chromium is green |
