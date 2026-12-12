import { afterAll, describe, expect, it } from 'vitest';
import { InProcessRunner } from '../../src/runner';
import { runTables, type TableRunOptions } from '../../src/runTables';
import { WorkerPoolRunner } from '../../src/pool';
import { parseTablesModule, tablesModule } from '../../src/tablesModule';

const options: TableRunOptions = {
  mode: 'classic',
  runSeed: 5,
  batch: 6,
  cap: 6,
  targets: { reserve: 100, upper: 1 },
  share: 0.5,
  k: 20,
  allowed: 0.05,
  maxIterations: 2,
};

describe('S5 — the same tables whatever the number of threads', { timeout: 60_000 }, () => {
  const one = new WorkerPoolRunner(1);
  const three = new WorkerPoolRunner(3);
  afterAll(async () => {
    await one.close();
    await three.close();
  });

  it('a pool of 1 and of 3 workers give the in-process runner’s tables, bit for bit', async () => {
    const here = await runTables(new InProcessRunner(), options);
    expect((await runTables(one, options)).data).toEqual(here.data);
    expect((await runTables(three, options)).data).toEqual(here.data);
  });

  it('results come back in index order, whichever worker finished first', async () => {
    const job = { mode: 'classic' as const, profile: (await import('@yacht/engine')).magistr, tables: null, runSeed: 9, observe: false };
    const results = await three.run(job, 10, 17);
    expect(results.map((r) => r.index)).toEqual([10, 11, 12, 13, 14, 15, 16]);
  });
});

describe('the generated tables module', () => {
  it('parses back to the same data, rounded to 4 decimals', async () => {
    const run = await runTables(new InProcessRunner(), options);
    const text = tablesModule('classic', run, options);
    expect(text).toContain('export const classicTables: TableData');
    // the header: the options, each iteration on its own line, and whether the targets were reached
    expect(text).toContain('cells seen in 50% of matches; blend k = 20;');
    expect(text).toContain('settled when at most 5% of those cells');
    expect(text).toMatch(/\n\/\/ {3}1: 6 matches, mean \d+\.\d, 0 cells over target\n\/\/ {3}2: 6 matches, mean \d+\.\d, 0 cells over target, settled\n/);
    // one row a line
    expect(text).toContain('],\n    "twos": [');
    expect(text).toMatch(/\],\n {4}\[/);
    expect(text).toContain('// Every often-visited cell reached its target.');
    expect(tablesModule('classic', { ...run, precise: false }, options)).toContain('// NOT every often-visited cell');
    const back = parseTablesModule(text);
    expect(back.reserve.yacht?.[5]).toBeCloseTo(run.data.reserve.yacht?.[5] ?? Number.NaN, 4);
    expect(back.upper[0b111111]?.[0]).toBeCloseTo(run.data.upper[0b111111]?.[0] ?? Number.NaN, 4);
    expect(parseTablesModule(tablesModule('classic', { ...run, data: back }, options))).toEqual(back);
  });
});
