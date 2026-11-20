import { describe, expect, it } from 'vitest';
import { magistr, tema } from '@yacht/engine';
import { playDuel, type DuelJob } from '../../src/playDuel';
import { WorkerPoolRunner } from '../../src/pool';
import { InProcessRunner } from '../../src/runner';
import { runDuels } from '../../src/runDuels';

const job: DuelJob = { mode: 'classic', profiles: [magistr, tema], tables: null, runSeed: 4 };

describe('T7 — duels: two bots, one match, the standings between them (§8.7)', () => {
  it('a whole match for both, who moves first alternating with the index', () => {
    const even = playDuel(job, 0);
    const odd = playDuel(job, 1);
    expect(even.first).toBe(0);
    expect(odd.first).toBe(1);
    for (const r of [even, odd]) for (const g of r.grands) expect(g).toBeGreaterThan(0);
    expect(playDuel(job, 5)).toEqual(playDuel(job, 5));
  });

  it('runDuels: batches until the win share is as precise as asked, or the cap', async () => {
    const loose = await runDuels(new InProcessRunner(), { job, batch: 4, cap: 12, halfWidth: 10 });
    expect(loose).toMatchObject({ precise: true, result: { duels: 4 } });
    // a half-width below 0 is out of reach whatever the duels (four alike would give exactly 0)
    const tight = await runDuels(new InProcessRunner(), { job, batch: 4, cap: 8, halfWidth: -1 });
    expect(tight).toMatchObject({ precise: false, result: { duels: 8 } });
  });

  it('a half-width exactly at the one asked for is reached', async () => {
    const reached = (await runDuels(new InProcessRunner(), { job, batch: 6, cap: 12, halfWidth: 10 })).result.halfWidth;
    const exact = await runDuels(new InProcessRunner(), { job, batch: 6, cap: 12, halfWidth: reached });
    expect(exact).toMatchObject({ precise: true, result: { duels: 6 } });
  });

  it('the same duels in a worker pool as here', { timeout: 60_000 }, async () => {
    const pool = new WorkerPoolRunner(2);
    try {
      expect(await pool.duels(job, 0, 6)).toEqual(await new InProcessRunner().duels(job, 0, 6));
    } finally {
      await pool.close();
    }
  });
});
