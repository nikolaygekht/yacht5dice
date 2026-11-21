import { describe, expect, it } from 'vitest';
import { classicTables, magistr, tema } from '@yacht/engine';
import { playDuel } from '../../src/playDuel';
import { InProcessRunner } from '../../src/runner';
import { runReport } from '../../src/runReport';
import { winShare } from '../../src/stats';

/** Four duels, whatever their precision. */
const DUELS = { batch: 4, cap: 4, halfWidth: 1 };

describe('S7 — runReport: each profile until its mean is as precise as asked', () => {
  it('stops each profile at the first batch whose mean is within the half-width, or the cap', async () => {
    const r = await runReport(new InProcessRunner(), {
      mode: 'classic',
      runSeed: 3,
      profiles: [tema, magistr],
      batch: 4,
      cap: 12,
      halfWidth: 1000,
      duels: DUELS,
    });
    // a half-width of 1000 points is met by the first batch
    expect(r.profiles.map((p) => [p.id, p.stats.matches, p.precise])).toEqual([
      ['tema', 4, true],
      ['magistr', 4, true],
    ]);
    // the head-to-head of each next profile against the one before, in duels
    expect(r.headToHead).toHaveLength(1);
    expect(r.headToHead[0]).toMatchObject({ pair: ['magistr', 'tema'], duels: 4 });
    // the same four duels played here
    const job = { mode: 'classic' as const, profiles: [magistr, tema] as const, tables: classicTables, runSeed: 3 };
    const here = winShare([0, 1, 2, 3].map((i) => playDuel(job, i)));
    expect(r.headToHead[0]?.share).toBe(here.share);
    expect(r.headToHead[0]?.halfWidth).toBe(here.halfWidth);
  });

  it('tells its progress after each batch: the profile, its matches, the half-width reached', async () => {
    const seen: [string, number][] = [];
    await runReport(
      new InProcessRunner(),
      { mode: 'classic', runSeed: 3, profiles: [tema], batch: 4, cap: 8, halfWidth: 0, duels: DUELS },
      (id, matches) => seen.push([id, matches]),
    );
    expect(seen).toEqual([
      ['tema', 4],
      ['tema', 8],
    ]);
  });

  it('a half-width exactly at the one asked for is reached', async () => {
    const options = { mode: 'classic' as const, runSeed: 3, profiles: [tema], batch: 4, cap: 8, halfWidth: 1000, duels: DUELS };
    const reached = (await runReport(new InProcessRunner(), options)).profiles[0]?.stats.halfWidth ?? 0;
    const r = await runReport(new InProcessRunner(), { ...options, halfWidth: reached });
    expect(r.profiles[0]).toMatchObject({ precise: true, stats: { matches: 4 } });
  });

  it('Color: with Color’s tables, solo and in duels', async () => {
    const r = await runReport(new InProcessRunner(), { mode: 'color', runSeed: 3, profiles: [tema, tema], batch: 2, cap: 2, halfWidth: 1000, duels: DUELS });
    expect(r.headToHead[0]?.duels).toBe(4);
    expect(r.profiles[0]?.stats.matches).toBe(2);
    expect(r.profiles[0]?.stats.colourScored).not.toBeNaN();
  });

  it('a half-width out of reach: the cap, and it says so', async () => {
    const r = await runReport(new InProcessRunner(), {
      mode: 'classic',
      runSeed: 3,
      profiles: [tema],
      batch: 4,
      cap: 8,
      halfWidth: 0,
      duels: DUELS,
    });
    expect(r.profiles[0]).toMatchObject({ id: 'tema', precise: false, stats: { matches: 8 } });
  });
});
