# 017-sim-guards — design

Phases 1, 2 and 4 of [`DEV_APPROACH.md`](../../DEV_APPROACH.md). Written **before** any code.

## Goal

The simulator never reports a run it did not make as a result: an empty or one-observation run is
refused or marked imprecise, a run without workers is refused, and the tables are written only from
matches played, all at once or not at all. It counts Yachts from the rules config, asks of a runner
only what it uses, and carries the tables' observations only for a table run. Verified by a red test
for each of [`016-modes/CODEX-REVIEW.md`](../016-modes/CODEX-REVIEW.md) #1, #6, #7 and C's Yacht count, and by the tables' data equal at 1 and
3 workers as before.

**Capability:** `SIM` (`BUILD-PLAN.md` §4)  ·  **Governing sections:** `GAME-DESIGN.md` §10.1–10.3;
D-014, D-043

## Not in this step

- Running the calibration again: nothing here changes a match, a decision or a table.
- The app's and the bot's findings: 018–020 (D-043).

## Modules

| Module | Role | Responsibility | Notes |
|---|---|---|---|
| `sim/src/args.ts` | Entity | Refuses `--batch`, `--turns` and `--workers` below 1 and `--cap` below 2 | `--seed` may be 0. Two observations are the fewest a variance has (#6) |
| `sim/src/pool.ts` | Boundary | Refuses a pool of fewer than one worker | its own guard, not only the CLI's (#7) |
| `sim/src/stats.ts` | Entity | A half-width is infinite below two observations, as `Tally`'s; Yachts counted by the rules' points | `profileStats`, `winShare`, `paired` (#6, C) |
| `sim/src/runTables.ts` | Controller | Refuses an iteration that played no match or whose mean is not finite; asks the runner only for `run` | before anything is written (#1, E) |
| `sim/src/runDuels.ts`, `runReport.ts` `solo` | Controller | Ask the runner only for what they call | `Pick<MatchRunner, 'duels'>`, `Pick<MatchRunner, 'run'>` (E) |
| `sim/src/playMatch.ts` | Controller | Observes the tables' cells only when the job asks (`observe`) | `observations: null` otherwise: a report sends a few hundred bytes a match, not some six thousand (performance) |
| `sim/src/runCheck.ts` | Controller | Keeps only the top tier's grand totals for the paired comparison | not every profile's results (performance) |
| `sim/src/replaceFile.ts` (new) | Boundary | Writes a file whole or not at all: a sibling written, read back and compared, then renamed over the old | the file operations are an argument, so a failure can be injected (security §file integrity) |
| `sim/src/cli.ts` | Boundary | Writes the tables through `replaceFile` | |

## Public surface

`Job.observe` (required: the caller says whether it wants observations); `MatchResult.observations`
becomes `Observations | null`. `replaceFile(path, text, io?)`. Nothing leaves the `sim` workspace.

## Seams

| Seam | Interface | Faked how | Used to test |
|---|---|---|---|
| matches | `Pick<MatchRunner, 'run'>` / `'duels'` | an object with the one method | an empty run, one-item batches, scripted duels without a dummy `run` |
| file operations | `FileIO` (`write`, `read`, `rename`, `remove`) | Node's own in a temporary folder; one operation replaced by a throwing one | a failed write or rename leaves the old file byte for byte |
| the CLI | the process | `node --import tsx sim/src/cli.ts …` as a child process | `--workers 0` exits with 1 |

## Decisions

- **`--cap` at least 2**, not a run that stops after one observation with an infinite half-width:
  the refusal says what is wrong before any match is played. The half-width is still infinite below
  two inside `stats.ts`, so a caller that gets there anyway (a test, a future command) is told
  "imprecise", not "precise".
- **`observe` required on `Job`**, not optional with a default: a table run that forgot it would
  otherwise build tables from nothing; `runTables` also refuses a match that comes back without
  observations.
- **Read back before rename**: the check the review asks for ("write and verify a temporary
  sibling"). The rename replaces the old file on Windows and POSIX alike.
