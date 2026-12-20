# 033-sonar — findings

The first analysis, 2026-12-20: SonarQube 26.12, project `Yacht`, 5,914 lines (`.svelte` and the
bots' tables left out). **Quality gate passed.** Bugs 3, vulnerabilities 0, security hotspots 0,
code smells 106; duplication 0.0 %; coverage 89.2 % (Vitest's, `lcov`); ratings A for security and
maintainability, C for reliability (the three `reduce` "bugs" below).

109 open issues by rule, with the proposed verdict (`DESIGN.md`: fix / design / noise).

| Rule | # | Where | What | Verdict |
|---|---|---|---|---|
| S5906 | 16 | engine tests | `toBe(null)` → `toBeNull()` | **fix** — same check, clearer failure |
| S9382 | 15 | `sim/src/run*.ts`, `app/src/bench/` | `await` inside a loop | **design** — sequential on purpose: each simulator job spreads over the workers itself; the bench measures one decision at a time |
| S1607 | 13 | e2e | skipped tests | **noise** — every `test.skip` gives its reason ("once per browser engine", "the phone size is the phone project's") |
| S7767 | 11 | `engine/src/random/rng.ts` (10), bench | `x \| 0` → `Math.trunc` | **design** — `\| 0` wraps to a 32-bit integer, `Math.trunc` does not; the generator and the keyed seeds rely on it (determinism, `CLAUDE.md`). Never change; ignored for `engine/src/random/` in `sonar-project.properties` |
| S3358 | 9 | app, sim, engine | nested ternaries | **noise** unless one reads badly — each looked at; none changes behaviour |
| S8783 | 9 | e2e | `check({ force: true })` | **design** — the radios are cards: the visible label covers a hidden input (the comment says so) |
| S3776 | 8 | `selection.ts` 38, `playDominance.ts` 32, `runCheck.ts` 28, `quirks.ts` 23, `scoring.ts` 21, `BotTurnPlayer.ts` 20, `runTables.ts` 17, `replay.ts` 16 | cognitive complexity over 15 | **design** for the flat dispatchers — `selection.next` (one input → one step, by focus), `quirks` (one case a quirk), `scoring` (one case a box); the two simulator reports to read before deciding |
| S7749 | 5 | seeds, words | `0xffff_ffff`, `0x1_0000_0000` "invalid grouping" | **noise** — hexadecimal grouped by four digits, as hex is read |
| S7755 | 4 | `dominance.ts`, bench | `a[a.length - 1]` → `a.at(-1)` | **fix** — the same value and type |
| S4624 | 4 | sim, bench | nested template literals | **noise** — report lines; splitting them reads worse |
| S6959 | 3 | `BotTurnPlayer.ts:77`, `quirks.ts:54`, `runCheck.ts:137` | `reduce()` without an initial value — throws on an empty array | **fix** (the user's) — none can be empty (a turn's options while a box is open, the quirk's boxes after `if (boxes.length === 0) return null`, the profiles of a check), but an initial value costs nothing: the first element, the same pick, ties included; no sentinel, which would hide an empty array |
| S1121 | 3 | `scoreNow.ts`, `diceSpace.ts` | an assignment inside an expression (memo fill) | **fix** — the memo written out in two lines; the same work |
| S7785 | 2 | `app/src/main.ts`, `sim/src/cli.ts` | async IIFE / promise chain → top-level await | **design** — the app's entry runs before the build's target is assumed to allow top-level await; the CLI's exit code set in its `catch` |
| S2925 | 1 | `roll.spec.ts:69` | a fixed wait | **design** — the test samples the page's size *during* the roll's motion, six times 80 ms apart; there is no condition to wait for |
| S7059 | 1 | `MatchSession.ts:72` | an async operation started in the constructor | **design** — a kept match restored plays on its bots' turns at once (D-047); the promise is kept in `#playing` and awaited |
| S1994 | 1 | `bench.ts:45` | the loop's condition tests what its increment does not change | **noise** — seeds are tried until enough positions are found |
| S6582 | 1 | `bench.ts:54` | an optional chain | **fix** |
| S6571 | 1 | `runCheck.ts:51` | `'basic' \| 'strong' \| 'top' \| string` | **fix** — the union says nothing; the type as it is used |
| S7776 | 1 | `sim/src/args.ts:80` | `MODES` an array searched with `includes` | **fix** — a `Set` |
| S7769 | 1 | `sim/src/estimate.ts:58` | `Math.sqrt(a² + b²)` → `Math.hypot` | **design** — `hypot` may differ in the last bits; the simulator's figures are reproduced exactly (§10) |

**Fixed: 29 issues by 7 rules** (S5906, S7755, S1121, S6959, S6582, S6571, S7776 — none changes
behaviour), and S7767 excluded for `engine/src/random/` so the next analysis does not raise it
again. The rest kept with the reasons above. The second analysis: 69 open, all of them kept.
