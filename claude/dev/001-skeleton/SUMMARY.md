# 001-skeleton — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`, in the working tree and in a fresh
copy)  ·  **Commits:** the one commit named `001-skeleton`
**Capability advanced:** `APP-SHELL` — status in `BUILD-PLAN.md` §4 updated to: in progress (build,
local run and test projects; the PWA half is next).

## What shipped

- **Workspaces** `engine` (`@yacht/engine`, pure TS, no dependencies), `app` (`@yacht/app`, Vite 8 +
  Svelte 5) and `e2e` (`@yacht/e2e`, Playwright). Shared `tsconfig.base.json` (`strict`),
  `eslint.config.js`, `vitest.config.ts`.
- **The app**: one screen whose heading and document title are *Yacht Dice Game*, from the string
  table `app/src/strings/en.ts` through `t()`; `data-engine-version` on `<main>` from the
  engine's `version()`. Built with `base: './'`, so `app/dist/` works under any path.
- **Three test projects**: `unit` (Vitest, Node, `*/test/unit/`), `integration` (Vitest, jsdom,
  `@testing-library/svelte`, `*/test/integration/`), `e2e` (Playwright: Chromium and WebKit ×
  390×844 and 1440×900, against the built site served from `/games/yacht/`). Tests live in `test/`
  beside `src/` (D-009).
- **Guards**: the engine's `lib` is ES2022 with no types, so DOM and Node names do not compile; ESLint
  forbids `Math.random`, `Date`, `performance`, `crypto`, timers, `globalThis` and `node:*` imports
  in `engine/src`; `@ts-ignore`, `any` and non-null `!` are lint errors; warnings fail.
- **Commands** (listed in `CLAUDE.md`): `dev`, `build`, `preview`, `typecheck`, `lint`,
  `test:unit`, `test:integration`, `test:e2e`, `coverage`, and the gate `verify`.

`version()` and `data-engine-version` are scaffolding: the first step with a real engine module
removes them unless something needs them.

## Deviations from the design

- TypeScript 6.0 instead of the latest 7.0 — `typescript-eslint` and `svelte-check` do not support 7
  yet.
- The integration project needs the `svelteTesting()` Vite plugin to mount Svelte 5 in jsdom.
- `globalThis` added to the engine's forbidden globals.
- The break-the-gate checks ran before the commit (copy aside, restore, `md5sum`), since commits
  wait for the user.

## What this step proved

- From the files to be committed, `npm ci`, `npx playwright install chromium webkit` and
  `npm run verify` pass.
- Each check fails on what it guards and nothing else — the break table in `DESIGN.md`
  §Acceptance, all eight rows exactly as written: `Math.random` → lint; `document` in the engine
  and a type error in a component → typecheck; a wrong engine value → unit + e2e; a heading that
  bypasses `t()` → integration + e2e; `main.ts` throwing and an absolute `base` → e2e only; a unit
  test touching `document` → unit only.
- The built site works from a sub-path in Chromium and WebKit at both reference sizes, with no
  failed request and no console error.
- The dev server serves the app with the engine imported from source, and hot-reloads an edit.

## Deferred

PWA (manifest, service worker, install, offline) — a later `APP-SHELL` step. StrykerJS — the first
step with logic. `sim` workspace — `SIM`. `fake-indexeddb` — `SAVE`. Deployment and the site path —
`BUILD-PLAN.md` §7. CI — not planned.

## For the next step

- `RULES` adds the first real engine modules under `engine/src/` with tests in
  `engine/test/unit/`; it decides whether `version()` stays.
- Run `npm run verify` before closing any step; the gate and its commands are in `CLAUDE.md`.
