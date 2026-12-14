// playDominance over two Classic duels (step 029): the holds it judges, and the measured fact it
// stands on — the bots choose no dominated hold (D-038; `sim dominance`: 0 in both modes). The
// Color path is the same code over 18 faces, too slow for a test (millions of rerolls a hold).
import { describe, expect, it } from 'vitest';
import { classicTables, lekha, magistr, tema } from '@yacht/engine';
import { playDominance } from '../../src/playDominance';
import { InProcessRunner } from '../../src/runner';

describe('playDominance — every hold with one roll left by a bot that looks ahead, judged', { timeout: 120_000 }, () => {
  const job = { mode: 'classic', profiles: [lekha, magistr], tables: classicTables, runSeed: 2026 } as const;

  it('the runner plays the duels asked, each as playDominance does', async () => {
    const duels = await new InProcessRunner().dominance(job, 0, 2);
    expect(duels).toEqual([playDominance(job, 0), playDominance(job, 1)]);
  });

  it('judges both bots’ holds, and none of them is dominated', () => {
    const judged = [0, 1].flatMap((i) => playDominance(job, i));
    expect(new Set(judged.map((j) => j.profile))).toEqual(new Set(['lekha', 'magistr']));
    expect(judged.filter((j) => j.dominated)).toEqual([]);
    expect(judged.every((j) => j.lost === 0)).toBe(true);
  });

  it('a bot that looks no further than the dice (horizon 0) is not judged', () => {
    const judged = playDominance({ ...job, profiles: [tema, magistr] }, 0);
    expect(judged.length).toBeGreaterThan(0);
    expect(judged.every((j) => j.profile === 'magistr')).toBe(true);
  });

  it('reads the measured tables or refuses', () => {
    expect(() => playDominance({ ...job, tables: null }, 0)).toThrow(/measured tables/);
  });
});
