# 001-skeleton — state

Live during phase 6 only. Short, current, and deleted-by-replacement rather than appended to
forever. Project-level state goes to the root [`STATE.md`](../../../STATE.md) and decisions to
[`DECISIONS.md`](../../DECISIONS.md), not here.

**Status:** done
**Current sub-step:** — (all seven done)

## Done so far

- [x] step 1 — workspace and engine
- [x] step 2 — lint and the purity guards
- [x] step 3 — the app (A8: dev server and hot reload checked in Chromium through a Playwright
  script — an edit to `App.svelte` appeared without a full reload)
- [x] step 4 — integration project
- [x] step 5 — end-to-end workspace
- [x] step 6 — the gate and the docs (A1: `npm ci`, browser install and `npm run verify` pass in a
  fresh copy of exactly the files to be committed)
- [x] step 7 — every break in `DESIGN.md` §Acceptance reddens exactly the named checks; all files
  restored and checked by `md5sum`

## Tool versions

Latest stable on 2026-11-12, except where noted.

| Package | Version |
|---|---|
| typescript | 6.0.3, pinned `~6.0` — **not** 7.0.2: `typescript-eslint` 8.72 needs `<6.1`, `svelte-check` 4.7 needs `^5 \|\| ^6` |
| vite / svelte / @sveltejs/vite-plugin-svelte / svelte-check | 8.3.8 / 5.57.3 / 7.3.1 / 4.7.8 |
| vitest / @vitest/coverage-v8 / jsdom / @testing-library/svelte | 5.1.0 / 5.1.0 / 31.0.0 / 5.4.2 |
| @playwright/test | 1.65.0 |
| eslint / @eslint/js / typescript-eslint / eslint-plugin-svelte / globals | 10.14.0 / 10.0.1 / 8.72.2 / 3.24.1 / 17.14.0 |

## Measurements

Coverage (`npm run coverage`): `engine/src/version.ts` 100%, `app/src/strings/*` 100%,
`App.svelte` 100% of statements (one compiler-generated branch at 50%). `app/src/main.ts` 0% at
layers 1–2 **by design**: it is the composition root, covered only by the end-to-end tests — the
"main.ts throws" break proves they cover it.

Mutation testing: not applicable — no logic in this step (`DESIGN.md` §Not in this step).

`npm audit`: two findings, both in build-time tooling only, neither reaches the built site:
`minimatch` ReDoS (GHSA-g3hv-75wg-m249) under `eslint` 10 and `typescript-estree`, and `deepmerge`
prototype poisoning (GHSA-gcqx-w48m-w2h4) under `vite-plugin-svelte`, no fix yet. Their inputs are
our own config and glob patterns. Revisit when fixes ship.

## Notes for the next session

- npm 12 did not record a dependency when `npm install --workspace=…` ran in the same session that
  first added the workspace to the root `workspaces` list; the second run did. Check the
  workspace's `package.json` after installing.
- From Git Bash, URL paths passed to tools need `MSYS_NO_PATHCONV=1` (noted in `CLAUDE.md`).

## Deviations from the plan

- **TypeScript 6.0, not the latest 7.0** — see the versions table; `CLAUDE.md` stack updated.
- **The integration project needs `svelteTesting()`** from `@testing-library/svelte/vite` (the
  risk named in `PLAN.md` happened); it also cleans up after each test.
- **`globalThis` is forbidden in `engine/src`** as well — it reaches every other forbidden global.
  `DESIGN.md` §Guards updated.
- **Breaks made before the commit**, with copy-aside and `md5sum`, not after it — commits wait for
  the user (`CLAUDE.md`). `PLAN.md` step 7 updated.
- **One `tsconfig.json` per workspace covers both `src/` and `test/`**: importing `vitest` brings
  no Node or DOM types, so the engine's tests are held to the same `lib` as its code.

## Blockers

None.
