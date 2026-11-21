import { describe, expect, it } from 'vitest';
import { classicRules, classicTables, colorTables, magistr, type Profile, type Tier } from '@yacht/engine';
import type { DuelResult } from '../../src/playDuel';
import type { MatchResult } from '../../src/playMatch';
import { runCheck, type CheckOptions } from '../../src/runCheck';
import type { MatchRunner } from '../../src/runner';

const profile = (id: string, tier: Tier): Profile => ({ ...magistr, id, tier: { classic: tier, color: tier } });
const zina = profile('zina', 'basic');
const lekha = profile('lekha', 'basic');
const strong = profile('s', 'strong');
const top = profile('t', 'top');

/** What each profile scores in its solo matches, and how it does in duels. */
interface Script {
  readonly grand: (id: string, i: number) => number;
  readonly upperBonus: (id: string) => number;
  readonly ms: number | ((id: string) => number);
  /** Does A beat B in duel i? */
  readonly wins: (a: string, b: string, i: number) => boolean;
}

const fake = (script: Script): MatchRunner => ({
  run: (job, from, to) =>
    Promise.resolve(
      Array.from({ length: to - from }, (_, k): MatchResult => {
        const i = from + k;
        return {
          index: i,
          scores: classicRules.boxes.map(() => 10),
          upperBonus: script.upperBonus(job.profile.id),
          yachtBonus: 0,
          colorYachtBonus: 0,
          grand: script.grand(job.profile.id, i),
          observations: { reserve: [], upper: [] },
          decisionMs: [typeof script.ms === 'number' ? script.ms : script.ms(job.profile.id)],
        };
      }),
    ),
  duels: (job, from, to) =>
    Promise.resolve(
      Array.from({ length: to - from }, (_, k): DuelResult => {
        const i = from + k;
        return { index: i, first: (i % 2) as 0 | 1, grands: script.wins(job.profiles[0].id, job.profiles[1].id, i) ? [1, 0] : [0, 1] };
      }),
    ),
});

const options: CheckOptions = {
  mode: 'classic',
  runSeed: 1,
  profiles: [zina, lekha, strong, top],
  // ten matches each, whatever their precision; duels and the cost in tens too
  solo: { batch: 10, cap: 10, halfWidth: 1000 },
  duels: { batch: 10, cap: 20, halfWidth: -1 },
  cost: { batch: 10, cap: 20, halfWidth: -1, limit: 3 },
  budgetMs: 100,
};

/** The calm Magister scores `cost` more than his character, ± 1 match by match. */
const grandWithCost = (cost: number) => (id: string, i: number) => 200 + (id === 't calm' ? cost + (i % 2 === 0 ? 1 : -1) : 0);

describe('K5 — the check’s verdicts (§10.3, D-020)', () => {
  it('every criterion passing: the pairs of the tiers, the cost, the style at home, the time', async () => {
    const c = await runCheck(
      fake({ grand: grandWithCost(2), upperBonus: (id) => (id === 'zina' || id === 't' ? 1 : 0), ms: 5, wins: () => true }),
      options,
    );
    expect(c.verdicts.map((v) => [v.criterion, v.pass])).toEqual([
      ['s beats zina in ≥ 60%', true],
      ['s beats lekha in ≥ 60%', true],
      ['t beats s beyond the noise', true],
      ['t loses ≤ 3 points to randomness', true],
      ['zina has the upper bonus most often but the top', true],
      ['decision p95 ≤ 100 ms', true],
    ]);
    expect(c.verdicts[0]?.measured).toBe('100.0% ± 0.0% over 10 duels');
    // differences 3, 1, 3, 1…: 2 ± 0.65 clears 3 at the first ten
    expect(c.verdicts[3]?.measured).toBe('2.0 ± 0.7 over 10 paired matches');
    expect(c.verdicts[4]?.measured).toBe('100.0%; next lekha 0.0%');
    // 40 solo, 3 pairs of 10 duels, 10 calm matches
    expect(c.matches).toBe(80);
    expect(c.profiles.map((p) => p.id)).toEqual(['zina', 'lekha', 's', 't']);
  });

  it('every criterion failing — the Magister by his interval, not his estimate', async () => {
    const c = await runCheck(
      fake({
        grand: grandWithCost(4),
        upperBonus: (id) => (id === 's' ? 1 : 0),
        ms: 150,
        // s loses to lekha; t wins every other duel against s — an estimate above 50%, an interval that holds it
        wins: (a, b, i) => (b === 'lekha' ? false : a === 't' ? i % 2 === 0 || i === 1 : true),
      }),
      options,
    );
    expect(c.verdicts.map((v) => [v.criterion, v.pass])).toEqual([
      ['s beats zina in ≥ 60%', true],
      ['s beats lekha in ≥ 60%', false],
      ['t beats s beyond the noise', false],
      ['t loses ≤ 3 points to randomness', false],
      ['zina has the upper bonus most often but the top', false],
      ['decision p95 ≤ 100 ms', false],
    ]);
    expect(c.verdicts[2]?.measured).toMatch(/^55\.0% ± \d+\.\d% over 20 duels$/);
    expect(c.verdicts[5]?.measured).toBe('slowest zina 150.0 ms');
  });

  it('a pair exactly at 60% passes; the cost exactly at the limit passes', async () => {
    const c = await runCheck(
      fake({ grand: (id) => 200 + (id === 't calm' ? 3 : 0), upperBonus: () => 0, ms: 1, wins: (a, b, i) => (a === 's' && b === 'lekha' ? i % 10 < 6 : true) }),
      options,
    );
    expect(c.verdicts[1]).toMatchObject({ measured: '60.0% ± 22.0% over 20 duels', pass: true });
    // a constant 3: 3 ± 0 — at the limit, never clear of it
    expect(c.verdicts[3]).toMatchObject({ measured: '3.0 ± 0.0 over 20 paired matches', pass: true });
  });

  it('the top paired with his own matches: the calm ones played on the same indexes', async () => {
    const seen: [string, number, number][] = [];
    const runner = fake({ grand: grandWithCost(4), upperBonus: () => 0, ms: 1, wins: () => true });
    const run = runner.run.bind(runner);
    await runCheck({ ...runner, run: (job, from, to) => (seen.push([job.profile.id, from, to]), run(job, from, to)) }, { ...options, profiles: [top] });
    // his ten solo matches, then the calm ten on the same seeds: 4 ± 0.7 is clear of 3 — done
    expect(seen).toEqual([
      ['t', 0, 10],
      ['t calm', 0, 10],
    ]);
  });

  it('a cost not yet clear of the limit: both sides extended, batch by batch, to the cap', async () => {
    const seen: [string, number, number][] = [];
    const runner = fake({ grand: grandWithCost(3), upperBonus: () => 0, ms: 1, wins: () => true });
    const run = runner.run.bind(runner);
    await runCheck({ ...runner, run: (job, from, to) => (seen.push([job.profile.id, from, to]), run(job, from, to)) }, { ...options, profiles: [top] });
    expect(seen).toEqual([
      ['t', 0, 10],
      ['t calm', 0, 10],
      ['t', 10, 20],
      ['t calm', 10, 20],
    ]);
  });

  it('a style is checked only in its home mode, against every tier but those it excepts', async () => {
    const c = await runCheck(fake({ grand: () => 200, upperBonus: (id) => (id === 't' ? 1 : 0), ms: 1, wins: () => true }), {
      ...options,
      mode: 'color',
    });
    expect(c.verdicts.map((v) => v.criterion)).toEqual([
      's beats zina in ≥ 60%',
      's beats lekha in ≥ 60%',
      't beats s beyond the noise',
      't loses ≤ 3 points to randomness',
      'lekha has the most Yachts',
      'lekha has the most zeros but the tema',
      'lekha has the largest σ / mean',
      'decision p95 ≤ 100 ms',
    ]);
    // all alike: lekha has no more than the others — a tie is not "the most"
    expect(c.verdicts.slice(4, 7).map((v) => v.pass)).toEqual([false, false, false]);
  });

  it('Lenny’s zeros against everyone but Timmy; his spread relative to his mean', async () => {
    const tema = profile('tema', 'basic');
    // lekha: grands 100 or 300 — σ 105.4 (the sample's, over ten), σ / mean 0.527; s: 600 or 800 — the same σ, 0.151
    const grand = (id: string, i: number) => (id === 'lekha' ? (i % 2 === 0 ? 100 : 300) : id === 's' ? (i % 2 === 0 ? 600 : 800) : 200);
    const runner = fake({ grand, upperBonus: () => 0, ms: 1, wins: () => true });
    const run = runner.run.bind(runner);
    // zeros: Timmy writes four, Lenny two, everyone else none
    const zeros: Record<string, number> = { tema: 4, lekha: 2 };
    // and Lenny alone makes Yachts
    const c = await runCheck(
      {
        ...runner,
        run: async (job, from, to) =>
          (await run(job, from, to)).map((r) => ({
            ...r,
            scores: r.scores.map((x, i) => (i < (zeros[job.profile.id] ?? 0) ? 0 : x)),
            yachtBonus: job.profile.id === 'lekha' ? 100 : 0,
          })),
      },
      { ...options, mode: 'color', profiles: [tema, zina, lekha, strong, top] },
    );
    const verdict = (what: string) => c.verdicts.find((v) => v.criterion.startsWith(`lekha has ${what}`));
    expect(verdict('the most Yachts')).toMatchObject({ measured: '1.000; next tema 0.000', pass: true });
    expect(verdict('the most zeros')).toMatchObject({ pass: true });
    expect(verdict('the most zeros')?.measured).toMatch(/; next zina 0\.0%$/);
    expect(verdict('the largest σ / mean')).toMatchObject({ pass: true });
    expect(verdict('the largest σ / mean')?.measured).toBe('0.527; next s 0.151');
  });

  it('each mode with its own tables, solo and in duels', async () => {
    const seen = new Set<unknown>();
    const runner = fake({ grand: () => 200, upperBonus: () => 0, ms: 1, wins: () => true });
    const watched: MatchRunner = {
      run: (job, from, to) => (seen.add(job.tables), runner.run(job, from, to)),
      duels: (job, from, to) => (seen.add(job.tables), runner.duels(job, from, to)),
    };
    await runCheck(watched, { ...options, mode: 'color' });
    expect([...seen]).toEqual([colorTables]);
    seen.clear();
    await runCheck(watched, options);
    expect([...seen]).toEqual([classicTables]);
  });

  it('tells its progress: each solo batch, each pair, each step of the cost', async () => {
    const lines: string[] = [];
    await runCheck(fake({ grand: grandWithCost(2), upperBonus: () => 0, ms: 1, wins: () => true }), { ...options, profiles: [strong, top] }, (l) => lines.push(l));
    expect(lines).toEqual([
      's: 10 matches, mean ± 0.0',
      't: 10 matches, mean ± 0.0',
      't beats s in 100.0% ± 0.0% over 10 duels',
      "t's randomness costs 2.0 ± 0.7 over 10 matches",
    ]);
  });

  it('the cost stops at its half-width, and extends to the cap but not past it', async () => {
    const calls: [string, number, number][] = [];
    const runner = fake({ grand: grandWithCost(3), upperBonus: () => 0, ms: 1, wins: () => true });
    const run = runner.run.bind(runner);
    const counting: MatchRunner = { ...runner, run: (job, from, to) => (calls.push([job.profile.id, from, to]), run(job, from, to)) };
    // 3 ± 0.65 never clears 3; a half-width of 1 is reached at once
    const loose = await runCheck(counting, { ...options, profiles: [top], cost: { ...options.cost, halfWidth: 1 } });
    expect(loose.verdicts[0]?.measured).toBe('3.0 ± 0.7 over 10 paired matches');
    // a constant 3 is exact: its half-width 0 reaches 0 at once, though it never clears the limit
    const exact = await runCheck(fake({ grand: (id) => 200 + (id === 't calm' ? 3 : 0), upperBonus: () => 0, ms: 1, wins: () => true }), {
      ...options,
      profiles: [top],
      cost: { ...options.cost, halfWidth: 0 },
    });
    expect(exact.verdicts[0]?.measured).toBe('3.0 ± 0.0 over 10 paired matches');
    calls.length = 0;
    await runCheck(counting, { ...options, profiles: [top], cost: { ...options.cost, cap: 15 } });
    expect(calls).toEqual([
      ['t', 0, 10],
      ['t calm', 0, 10],
      ['t', 10, 15],
      ['t calm', 10, 15],
    ]);
  });

  it('decision time: the slowest profile’s p95, at the budget passing', async () => {
    const c = await runCheck(fake({ grand: () => 200, upperBonus: () => 0, ms: (id) => (id === 's' ? 100 : 1), wins: () => true }), options);
    expect(c.verdicts.at(-1)).toEqual({ criterion: 'decision p95 ≤ 100 ms', measured: 'slowest s 100.0 ms', pass: true });
  });
});
