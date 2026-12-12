import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { magistr, tema } from '@yacht/engine';
import { WorkerPoolRunner } from '../../src/pool';
import { InProcessRunner } from '../../src/runner';
import { runDuels } from '../../src/runDuels';
import { solo } from '../../src/runReport';
import { runTables } from '../../src/runTables';
import type { Job } from '../../src/playMatch';
import { NODE_IO, replaceFile } from '../../src/replaceFile';

// CODEX-REVIEW #7: with no worker a run's promise never settles, Node exits with nothing pending, and
// the run looks like a success.
describe('no run without a worker (CODEX-REVIEW #7)', () => {
  it('a pool of fewer than one worker is refused', () => {
    for (const size of [0, -1, 1.5]) expect(() => new WorkerPoolRunner(size)).toThrow(RangeError);
  });

  it('the command line with --workers 0 exits with 1 and says why', { timeout: 30_000 }, () => {
    const cli = fileURLToPath(new URL('../../src/cli.ts', import.meta.url));
    const r = spawnSync(process.execPath, ['--import', 'tsx', cli, 'effect', 'classic', '--workers', '0'], { encoding: 'utf8' });
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/--workers/);
  });
});

// CODEX-REVIEW #6: one observation gave a half-width of NaN, NaN > asked was false, and the run
// stopped after its first batch as if it were precise.
describe('a run of one-item batches goes on past the first (CODEX-REVIEW #6)', () => {
  it('duels: the second batch runs; one duel alone is never precise', async () => {
    const job = { mode: 'classic' as const, profiles: [magistr, tema] as const, tables: null, runSeed: 4 };
    const one = await runDuels(new InProcessRunner(), { job, batch: 1, cap: 2, halfWidth: 1 });
    expect(one.result.duels).toBe(2);
  });

  it('solo matches: the second batch runs', async () => {
    const r = await solo(new InProcessRunner(), { mode: 'classic', runSeed: 4, profile: tema, batch: 1, cap: 2, halfWidth: 1000 });
    expect(r.results).toHaveLength(2);
    expect(r.report.precise).toBe(true); // two matches have a variance, and ±1000 points is reached
  });
});

// CODEX-REVIEW #1: an empty run had no cells, so none over target; the tables came out as the priors
// alone, "every often-visited cell reached its target", and the CLI wrote them over the measured ones.
describe('no tables from a run that played nothing (CODEX-REVIEW #1)', () => {
  const options = {
    mode: 'classic' as const,
    runSeed: 5,
    batch: 6,
    cap: 6,
    targets: { reserve: 100, upper: 1 },
    share: 0.5,
    k: 20,
    allowed: 0.05,
    maxIterations: 2,
  };

  it('a cap of 0 or a batch of 0 is refused before any table is made', async () => {
    await expect(runTables(new InProcessRunner(), { ...options, cap: 0 })).rejects.toThrow(/no match/);
    await expect(runTables(new InProcessRunner(), { ...options, batch: 0 })).rejects.toThrow(/no match/);
  });

  it('a runner that plays nothing is refused', async () => {
    await expect(runTables({ run: () => Promise.resolve([]) }, options)).rejects.toThrow(/no match/);
  });

  it('a match without observations is refused: a table run must ask for them', async () => {
    const inner = new InProcessRunner();
    const blind = { run: async (job: Job, from: number, to: number) => (await inner.run(job, from, to)).map((r) => ({ ...r, observations: null })) };
    await expect(runTables(blind, options)).rejects.toThrow(/observations/);
  });
});

describe('replaceFile: the tables written whole or not at all (CODEX-REVIEW, file integrity)', () => {
  const OLD = 'export const old = 1;\n';
  const NEW = 'export const fresh = 2;\n';
  let dir = '';
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'yacht-replace-'));
    writeFileSync(join(dir, 'classic.ts'), OLD);
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));
  const file = () => join(dir, 'classic.ts');
  const left = () => readdirSync(dir).sort();

  it('a good write replaces the file and leaves nothing beside it', () => {
    replaceFile(file(), NEW);
    expect(readFileSync(file(), 'utf8')).toBe(NEW);
    expect(left()).toEqual(['classic.ts']);
  });

  it.each([
    ['the write throws', { write: () => { throw new Error('disk full'); } }],
    ['the read-back differs', { read: () => 'half a file' }],
    ['the rename throws', { rename: () => { throw new Error('locked'); } }],
  ] as const)('%s: the old file byte for byte, no sibling left', (_, broken) => {
    expect(() => replaceFile(file(), NEW, { ...NODE_IO, ...broken })).toThrow();
    expect(readFileSync(file(), 'utf8')).toBe(OLD);
    expect(left()).toEqual(['classic.ts']);
  });
});
