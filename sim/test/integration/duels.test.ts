import { describe, expect, it } from 'vitest';
import { magistr, tema } from '@yacht/engine';
import { playDuel, type DuelJob, type DuelResult } from '../../src/playDuel';
import { WorkerPoolRunner } from '../../src/pool';
import { InProcessRunner, type MatchRunner } from '../../src/runner';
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

/** Duels scripted by index: A wins where `wins(i)`. */
const scripted = (wins: (i: number) => boolean): MatchRunner => ({
  run: () => Promise.reject(new Error('no solo matches here')),
  duels: (_, from, to) =>
    Promise.resolve(
      Array.from({ length: to - from }, (_, k): DuelResult => {
        const i = from + k;
        return { index: i, first: (i % 2) as 0 | 1, grands: wins(i) ? [1, 0] : [0, 1] };
      }),
    ),
});

describe('K3 — duels decided where they can be (D-020)', () => {
  // a half-width of −1 is never reached: only the threshold or the cap can stop these
  const o = { job, batch: 4, cap: 40, halfWidth: -1 };

  it('stops once the interval lies wholly above the threshold — or wholly below', async () => {
    expect((await runDuels(scripted(() => true), { ...o, threshold: 0.6 })).result.duels).toBe(4);
    expect((await runDuels(scripted(() => false), { ...o, threshold: 0.6 })).result.duels).toBe(4);
  });

  it('runs on while the interval still holds it', async () => {
    // half and half: after 4 the interval is 0.5 ± 0.57 and holds 0.9; after 8, 0.5 ± 0.37 and does not
    expect((await runDuels(scripted((i) => i % 2 === 0), { ...o, threshold: 0.9 })).result.duels).toBe(8);
    // an interval that only touches the threshold does not clear it: four wins, 100% ± 0, against 100%
    expect((await runDuels(scripted(() => true), { ...o, threshold: 1 })).result.duels).toBe(40);
    // at the threshold itself it never clears: the cap
    expect((await runDuels(scripted((i) => i % 2 === 0), { ...o, threshold: 0.5 })).result).toMatchObject({ duels: 40, share: 0.5 });
  });

  it('without a threshold, only the half-width or the cap', async () => {
    expect((await runDuels(scripted(() => true), o)).result.duels).toBe(40);
  });
});
