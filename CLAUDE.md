# Working in this repository

## Purpose

**Yacht Dice Game** — a dice game in the Yacht family (five dice, up to three rolls a turn, a
scorecard of combinations) in two rule sets, Classic and Color, with seven computer opponents that
each have a character and a calibrated strength. A web app shipped as an installable, offline PWA,
hosted on our own website.

The rules are the foundation; **the opponents are the value** — readable characters at strengths
that are measured, not guessed.

## Where things live

Each document owns its subject; the others link rather than restate it. Put a fact in one place.

| Document | Owns | Does not own |
|---|---|---|
| `CLAUDE.md` (this) | Rules to follow without being asked: the ground rules, the gotcha list, the technology stack, where things live, housekeeping | Rules of the game, priorities, rationale |
| `claude/GAME-DESIGN.md` | **What the game is**: rules, scoring, modes, the opponents' model, the roster and its parameters, acceptance criteria for the bots. Authoritative | Build order, process, interface |
| `claude/UI.md`, `claude/sketches/` | **What the interface is**: screens, layouts, characters' looks, visual language; the sketch canvas sources | Rules, decisions' rationale |
| `claude/BUILD-PLAN.md` | **What** we build and **at what priority**: platform, architecture, the capability inventory with status, hosting, risks | Rules, per-step process |
| `claude/DECISIONS.md` | **Why** — product, interface and architecture decisions, alternatives rejected, as numbered D-entries | The architecture as it stands (that is the build plan) |
| `claude/DEV_APPROACH.md` | **How a step is run**: design (ECB + SOLID), test pyramid, seams, ordered sub-steps, execution | Scope, priorities, rules |
| `claude/dev/NNN-step-name/` | The per-step record: `DESIGN.md`, `PLAN.md`, `STATE.md`, `SUMMARY.md` | Anything durable — that gets promoted |
| `README.md`, `docs/` | **The game for its players**: what it is, how to play, the modes, the opponents, using the app; building from source in brief (D-055) | Anything not already decided in the documents above — they retell `GAME-DESIGN.md`, which wins |
| `STATE.md` | **Where we are**: what is ready, what changed last session, what is next. Nothing else | Decisions, rules, scope |

`archive/` holds the source materials the game design was built from. It is **gitignored** and stays
out of the repository.

The sketch canvas is a claude.ai artifact (https://claude.ai/artifact/9yvrQVzMJkgVjyLAz8JCn7). Its
sources are `claude/sketches/`; the artifact serves each file as `project/<name>`. Change the sources
here first, then republish.

## Ground rules

**`GAME-DESIGN.md` is the source of truth for the game.** If code and the document disagree, the
document wins — or the document has a bug worth fixing, not working around silently. A rule the
document does not state is a gap to fill there, not a judgement call to make in code.

**Design and plan before code.** Follow `claude/DEV_APPROACH.md`: small verifiable steps, each
designed (modules and responsibilities, ECB + SOLID), then its test pyramid and seams planned, then
broken into ordered sub-steps, and only then executed. **Do not open a source file for a new step
before its `DESIGN.md` and `PLAN.md` exist.**

**The engine is pure.** `engine/` is TypeScript with no DOM, no browser or Node API, no clock and no
`Math.random`. It runs unchanged in the browser, in the Web Worker and in the simulator.

**A bot that plays wrong is worse than a bot that plays weak.** Every move is legal, the Joker rule
holds, and a bot never knows what it may not know (`GAME-DESIGN.md` §8.1). Weakness comes from the
profile — horizon, reserve, randomness within the cutoff — never from a bug.

**Language.** Project documentation is in English (D-006). The game is English first; other
languages are localizations (D-001). Russian character names and other Russian-localization material
stay in Russian.

### Non-obvious gotchas

- **Determinism across browser engines.** The same seed and the same human decisions must give the
  same bot moves everywhere (`GAME-DESIGN.md` §8.7). Our own seeded PRNG only; and `Math.exp` /
  `Math.pow` can differ in the last bits between V8, JavaScriptCore and SpiderMonkey — layer 1
  randomness uses `exp`, so it goes through our own implementation or a fixed rounding
  (`BUILD-PLAN.md` §3.2).
- **The bot gets a `BotView`, never the game state.** In Duplicate it must not see the scenario or
  how the player played the current turn. Fairness is enforced by what the bot receives, not by a
  promise not to look.
- **Point values come from the rules config**, never from constants (`GAME-DESIGN.md` §6.2).
- **"Opponent logic" or "bot", never "AI"** — in documents, code identifiers and game text.
- **Nothing is taken from the reference game except its scoring model** (`GAME-DESIGN.md` §0.1,
  §11). Its opponent logic is an example of what to avoid; the portraits, names and look are ours.
- **The word "Yahtzee" never appears in the game** — not in text, box names or code identifiers. The
  box is `Yacht` (D-004, D-005). It appears only where the documents discuss other games.
- **Interface strings live in a string table** from day one (D-001).
- **Two layouts, one game** — phone portrait 390×844 and full screen 1440×900 (D-002).
- **Measure a phone over https.** iOS Safari ran our page about ten times slower over plain http
  from a local address than over https (D-031); the bench takes a certificate (below).

## Technology stack

Canonical list — other documents point here rather than repeat it.

TypeScript 6.0 (`strict`; not 7 until `typescript-eslint` and `svelte-check` support it), **Vite**,
**Svelte 5** (plain Svelte, no SvelteKit), **vite-plugin-pwa** (manifest + Workbox service worker),
**@fontsource** (Inter, Unbounded — the fonts served from our own files),
npm workspaces (`engine`, `app`, `e2e`, `sim`), Node LTS (≥ 22), **tsx** to run `sim`'s TypeScript
in Node and its worker threads (D-015). Tests:
**Vitest** (with v8 coverage; projects `unit` in Node and `integration` in **jsdom**),
**@testing-library/svelte**, **fake-indexeddb**, **Playwright** (Chromium and WebKit — D-008),
**StrykerJS** for mutation testing; **SonarQube** by hand on our own server (D-063). Checks: **svelte-check**, **ESLint** with **typescript-eslint**
and **eslint-plugin-svelte**.

`engine` has no runtime dependencies.

Tests live in each workspace's `test/unit/` and `test/integration/`, mirroring `src/` (D-009).

### Commands

| Command | Does |
|---|---|
| `npm ci` then `npx playwright install chromium webkit` | set up a fresh clone |
| `npm run dev` | dev server with hot reload |
| `npm run build` / `npm run preview` | static site in `app/dist/` / serve it |
| `npm run typecheck`, `npm run lint` | `tsc` + `svelte-check`; ESLint, warnings are errors |
| `npm run test:unit`, `test:integration`, `test:e2e` | one test project each; `test:e2e` builds first |
| `npm run coverage` | unit + integration with v8 coverage |
| `npm run verify` | **all of the above in order — run before a step closes** |
| `npm run mutation` | StrykerJS on the files named in `stryker.config.json`, with every workspace's tests minus `*.matches.test.ts` (`vitest.mutation.config.ts`, D-013, D-054) — periodically, not every step (D-018); not part of `verify` |
| `cd app && npx vite build --config vite.bench.config.ts`, then `npx vite preview --config vite.bench.config.ts --host` | R2's bench — the bot's decision time in its worker, `/bench.html`, built into `app/dist-bench/`, never into the app; over https with `BENCH_CERT` / `BENCH_KEY` set to a certificate and its key (a self-signed one: `openssl req -x509 …`) |
| `node scripts/deploy.mjs` | local only, gitignored (D-058): builds the game, puts it on the public site, checks the headers a PWA needs |
| `npx vitest run --coverage --coverage.reporter=lcov`, then `set -a; . ./.sonar.env; set +a; npx @sonar/scan` | SonarQube by hand (D-063): coverage for it, then the analysis of project `Yacht`; `.sonar.env` (gitignored) holds the server's address and the tokens — never commit them |
| `npm run sim -- tables <classic\|color>` | the simulator recomputes a mode's tables into `engine/src/bot/data/` (§10.1); `report <mode>` and `combos` print §10.2's reports and §12's chances; `check <mode>` judges §10.3 (the tiers, D-020); `dominance <mode>` counts the dominated holds chosen (D-037, D-038) — run long jobs with `--workers` at half the cores |

From Git Bash, pass URL paths to tools with `MSYS_NO_PATHCONV=1`, or Bash rewrites `/games/…` into a
Windows path.

## Housekeeping

**Start a session by reading [`STATE.md`](STATE.md)** — what is ready, what changed last session,
what is next. It is state only; do not let decisions or rules accumulate there.

Keep the documents true as you work:

| When you… | Update |
|---|---|
| finish a session | `STATE.md` — all three sections |
| commit | `STATE.md`'s header line **first**, in the same commit, phrased so it is true *after* the commit lands |
| decide something, or reject an alternative | `claude/DECISIONS.md` (new entry; supersede, never rewrite) |
| change a rule, a value or an opponent | `claude/GAME-DESIGN.md` — not a note elsewhere; then `docs/` where it tells the same |
| change a screen or the visual language | `claude/UI.md` and the sketches, then republish the canvas |
| advance or complete a capability | its status in `claude/BUILD-PLAN.md` §4 |
| close a step | the step's `SUMMARY.md`, then `claude/dev/README.md` |

Commit and push only when asked. Work directly on `main` — no branches unless requested. Commits
name their step (`001-step-name: …`).

**`STATE.md`'s header names no commit hash**, deliberately: a file cannot name the commit it is part
of. It says the date, whether the tree is clean or what is still uncommitted. Hashes belong in §2,
where they are past-tense claims about work already landed.

# Ground Rules

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.** The step process in
`claude/DEV_APPROACH.md` is how this is done here; the principle:

- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant
clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.
