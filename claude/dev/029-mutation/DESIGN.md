# 029-mutation — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The periodic mutation run (D-018) taken in full and its open mutants worked through in one pass:
every one in scope either killed by a test that states behaviour the documents name, or recorded as
equivalent (or not worth a test) with its reason. Verified by re-running StrykerJS on the touched
files only, and `npm run verify`.

**Capability:** none — an audit (`claude/dev/README.md`)  ·  **Governing sections:** D-013, D-018,
D-054; `GAME-DESIGN.md` §6, §7, §8 for what the tests assert.

## Not in this step

- **Files unchanged since the last run** (009, `65a491d`): their survivors were judged then.
- **Timed-out mutants** (141): counted as caught. `WorkerDecider.ts`'s 22 timeouts of 37 and the
  random generators' are the worker's and the loops' nature, not a gap.
- **Svelte components**: e2e's (D-054).
- **Changing behaviour.** A survivor that shows dead or wrong code is reported to the user, not
  quietly removed.

## Scope

The run's open mutants in the files changed since 009 and the app's ten — 31 files, 409 open
(survived, no coverage, errors): [`SURVIVORS.md`](SURVIVORS.md), generated from the run's report.

## Triage

Each open mutant gets one of four verdicts, recorded per file in `SUMMARY.md`:

| Verdict | Meaning | Done how |
|---|---|---|
| **gap** | a behaviour the documents name that no test pins | a test in the file's own unit or integration suite, asserting the behaviour, not the code's shape |
| **artefact** | caught, but not counted: the test errs outside a test (a table built when the file loads), or the only test is a volume one (D-013) | the test restructured so the mutant fails a test; or a small non-volume test |
| **equivalent** | no input tells the mutant from the original (a bound never reached, an error's name, a defensive branch the types already exclude) | recorded with the reason |
| **cosmetic** | changes only text or formatting no rule depends on (a message's wording, a log line) | recorded; no test that would only freeze wording |

Already seen from the report:

- `wire.ts`'s **64 errors** are an artefact: `wire.test.ts` builds its `it.each` tables when the file
  loads (`broken(...)`, `with_(...)` call `encodeRequest` and `Bot.decide`), so a mutant that breaks
  them fails the file before any test runs. The tables become thunks, built inside the test.
- `Answerer.ts` (6 without coverage): only `wire.matches.test.ts` reaches it, a volume test.
- `playDominance.ts` and `runDominance.ts` (44%, 42%): to be read — their tests may assert only
  totals.

## Seams

The existing ones; nothing new expected. If a gap needs a seam the code lacks, that is a finding to
report, not a reason to add one here.

## Decisions

- **One full run, then touched files only** (D-018): the re-run is
  `npx stryker run --mutate <files> --concurrency 16`, on an idle machine.
- **No mutation-only tests.** A test exists because a behaviour deserves pinning; the mutant is how
  we noticed it was not.

## Open questions

None yet.
