# 017-sim-guards — summary

Written when the step closes. **Assume this is the only file from this folder anyone reads again.**

**Outcome:** completed  ·  **Gate:** passed (`npm run verify`: unit 636, integration 247, e2e 78 + 22
skipped by design)  ·  **Commits:** the one commit named
`017-sim-guards`
**Capability advanced:** `SIM` — stays done; the simulator refuses what it cannot measure. The first
of D-043's four steps for the code review ([`016-modes/CODEX-REVIEW.md`](../016-modes/CODEX-REVIEW.md)).

## What shipped

- **No run without matches** (#1, #6, #7). `args.ts`: `--batch`, `--workers`, `--turns` at least
  1, `--cap` at least 2, `--seed` still from 0; the message names the least. `WorkerPoolRunner`
  refuses fewer than one worker itself. `runTables` refuses an iteration that played no match, and a
  match that came back without observations, before any table is made.
- **One observation is not precise** (#6). `stats.ts`: the half-width of `profileStats`,
  `winShare` and `paired` is infinite below two observations, as `Tally`'s cells were; a run of
  one-item batches goes on to its second.
- **The tables written whole or not at all** (file integrity). `replaceFile.ts`: a sibling written,
  read back, compared, then renamed over; on any failure the sibling removed and the old file left
  as it was. The CLI writes the tables through it.
- **Yachts by the rules** (C). `yachtsPerMatch` reads `rules.points.yacht` and `rules.yachtBonus`.
- **Narrow runners** (E). `runTables` and `solo` take `Pick<MatchRunner, 'run'>`, `runDuels`
  `Pick<MatchRunner, 'duels'>`; the scripted duel runner lost its dummy `run`.
- **Observations only for the tables** (performance). `Job.observe` (required); unobserved,
  `observations` is null and no snapshot is taken; the match is otherwise the same. `runCheck` keeps
  only the top tier's grand totals for the paired comparison.
- **Tests:** unit — the flags' minimums, an infinite half-width at one observation, the Yacht count
  under a config of 60 and 80. Integration (`guards.test.ts`) — the pool and the CLI with no worker
  (exit 1), one-item batches in duels and solo, an empty table run three ways, `replaceFile` with a
  write, a read-back and a rename failing; `runTables.test.ts` — an unobserved match equals the
  observed one but for its observations.

## Measurements

One Color match of the Magister (run seed 2026, index 0, clock at zero), `v8.serialize`: **6,154
bytes observed, 244 not**. A fixed solo job — the seven profiles × two modes × 2,000 matches, 16
workers, every result kept as `runCheck` keeps them — before / after: 389 / 384 s (the same: the
bots' decisions dominate), peak RSS 2,650 / 2,379 MiB, **peak main-thread heap 339 / 62 MiB**. The
tables equal at 1 and 3 workers, as before (S5).

## Deviations from the design

None.

## Left for later

The other three steps of D-043: 018 `Bot.#decide`, 019 the match's turn, 020 the line-up.
