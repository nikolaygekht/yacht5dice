import { describe, expect, it } from 'vitest';
import { classicTables, magistr, tema } from '@yacht/engine';
import { playMatch } from '../../src/playMatch';
import { InProcessRunner } from '../../src/runner';
import { runReport } from '../../src/runReport';

describe('S7 — runReport: each profile until its mean is as precise as asked', () => {
  it('stops each profile at the first batch whose mean is within the half-width, or the cap', async () => {
    const r = await runReport(new InProcessRunner(), {
      mode: 'classic',
      runSeed: 3,
      profiles: [tema, magistr],
      batch: 4,
      cap: 12,
      halfWidth: 1000,
    });
    // a half-width of 1000 points is met by the first batch
    expect(r.profiles.map((p) => [p.id, p.stats.matches, p.precise])).toEqual([
      ['tema', 4, true],
      ['magistr', 4, true],
    ]);
    // the head-to-head of each next profile against the one before
    expect(r.headToHead).toHaveLength(1);
    expect(r.headToHead[0]?.pair).toEqual(['magistr', 'tema']);
    // the same four seeds played here, compared by hand
    const grand = (profile: typeof tema, i: number) =>
      playMatch({ mode: 'classic', profile, tables: classicTables, runSeed: 3 }, i, () => 0).grand;
    const wins = [0, 1, 2, 3].reduce((w, i) => {
      const [m, t] = [grand(magistr, i), grand(tema, i)];
      return w + (m > t ? 1 : m === t ? 0.5 : 0);
    }, 0);
    expect(r.headToHead[0]?.share).toBe(wins / 4);
  });

  it('tells its progress after each batch: the profile, its matches, the half-width reached', async () => {
    const seen: [string, number][] = [];
    await runReport(
      new InProcessRunner(),
      { mode: 'classic', runSeed: 3, profiles: [tema], batch: 4, cap: 8, halfWidth: 0 },
      (id, matches) => seen.push([id, matches]),
    );
    expect(seen).toEqual([
      ['tema', 4],
      ['tema', 8],
    ]);
  });

  it('a half-width exactly at the one asked for is reached', async () => {
    const options = { mode: 'classic' as const, runSeed: 3, profiles: [tema], batch: 4, cap: 8, halfWidth: 1000 };
    const reached = (await runReport(new InProcessRunner(), options)).profiles[0]?.stats.halfWidth ?? 0;
    const r = await runReport(new InProcessRunner(), { ...options, halfWidth: reached });
    expect(r.profiles[0]).toMatchObject({ precise: true, stats: { matches: 4 } });
  });

  it('Color: with Color’s tables', async () => {
    const r = await runReport(new InProcessRunner(), { mode: 'color', runSeed: 3, profiles: [tema], batch: 2, cap: 2, halfWidth: 1000 });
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
    });
    expect(r.profiles[0]).toMatchObject({ id: 'tema', precise: false, stats: { matches: 8 } });
  });
});
