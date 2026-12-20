# 033-sonar — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code. The
user's request, 2026-12-20: the whole code through SonarQube, on our own server in Docker.

## Goal

One SonarQube analysis of the repository, and its findings worked through in one pass: each either
fixed, or recorded as not worth fixing with its reason — as 029 did for the mutants. Verified by a
second analysis after the fixes, and `npm run verify`.

**Capability:** none — an audit (`claude/dev/README.md`)  ·  **Governing sections:** `CLAUDE.md`
(the ground rules, the gotchas), `DEV_APPROACH.md`; D-018 for how an audit is run.

## Not in this step

- **A standing gate.** Sonar runs by hand, when the user asks; not in `verify`, not in CI.
- **The Svelte components' markup.** SonarQube 26.12 has no Svelte analyzer (its languages: `ts`,
  `js`, `css`, `web` and others); `.svelte` files are left out. Their logic is the `.ts` beside them;
  their behaviour is the integration and end-to-end tests'.
- **Generated and non-code files**: the bots' tables (`engine/src/bot/data/`), `claude/` (the
  sketches), `video/`, `docs/`.
- **Changing behaviour.** A finding that shows wrong or dead code is reported to the user, not
  quietly changed (as in 029).

## The analysis

- **Server**: our SonarQube in Docker on the LAN, project `Yacht`. Its address and both tokens (the
  analysis token, the read token) live in `.sonar.env` at the root, **gitignored**, never in a
  committed file, a command's text or a document.
- **Scanner**: `npx @sonar/scan` (SonarSource's npm package), on this machine's Java 21 and Node
  22 — the TypeScript analyzer needs Node where it runs, so not the Docker image of the scanner.
- **Settings**: `sonar-project.properties`, committed — no secrets: the key, the sources
  (`engine/src`, `app/src`, `sim/src`), the tests (each workspace's `test/`, `e2e/`), the
  exclusions above, the coverage report.
- **Coverage**: `vitest run --coverage` with an `lcov` reporter given on the command line, so the
  repository's coverage settings stay as they are.

## Triage

Each finding gets one verdict, recorded in `SUMMARY.md` by rule:

| Verdict | Meaning | Done how |
|---|---|---|
| **fix** | a real defect or a clear improvement in the code's own terms | changed, the tests still green; a test first where it is a bug |
| **design** | the rule meets a decision the documents made (determinism, the engine's purity, the `BotView`) | kept, the decision named |
| **noise** | the rule does not fit the code (a test's literal, a generated shape, a false positive) | kept, the reason in one line |

Cognitive complexity in the bots' search is judged by reading, not by the number: split only where
a function has two jobs (`CLAUDE.md`, SOLID), never to meet the threshold.

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `sonar-project.properties` | — | What the scanner reads and leaves out | no secrets |
| `.sonar.env` | — | The server's address and tokens | gitignored |
| the files the findings name | — | as each verdict says | |

## Decisions

- **By hand, not a gate**: the user asked for a run; `verify` already holds types, lint, tests and
  coverage, and mutation runs are periodic (D-018).
- **The local scanner**, not its Docker image: the TypeScript analysis needs Node beside it.

## Open questions

None.
