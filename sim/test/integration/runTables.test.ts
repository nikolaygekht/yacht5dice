import { describe, expect, it } from 'vitest';
import { classicRules, colorRules, magistr, tablesFromData, tema, type Profile } from '@yacht/engine';
import type { DuelJob } from '../../src/playDuel';
import { playMatch, type Job, type MatchResult } from '../../src/playMatch';
import { InProcessRunner, type MatchRunner } from '../../src/runner';
import { runTables, type TableRunOptions } from '../../src/runTables';

/** The in-process runner, keeping each call's job and results. */
class Recording implements MatchRunner {
  readonly calls: { job: Job; results: MatchResult[] }[] = [];
  readonly #inner = new InProcessRunner();
  async run(job: Job, from: number, to: number) {
    const results = await this.#inner.run(job, from, to);
    this.calls.push({ job, results });
    return results;
  }
  duels(job: DuelJob, from: number, to: number) {
    return this.#inner.duels(job, from, to);
  }
}

const counter = () => {
  let t = 0;
  return () => t++;
};

describe('playMatch — one solo match of a profile, through the controllers', () => {
  it.each([
    ['classic', classicRules],
    ['color', colorRules],
  ] as const)('%s: a whole legal match, and what it tells the tables', (mode, rules) => {
    const job: Job = { mode, profile: magistr, tables: null, runSeed: 7, observe: true };
    const r = playMatch(job, 3, counter());
    const n = rules.boxes.length;
    expect(r.index).toBe(3);
    expect(r.scores).toHaveLength(n);
    expect(r.scores.every((s) => s >= 0)).toBe(true);
    // after turn t, n − t boxes are open: Σ = n(n − 1)/2 Reserve observations
    expect(r.observations?.reserve).toHaveLength((n * (n - 1)) / 2);
    expect(r.observations?.upper.length).toBeGreaterThan(0);
    // one time per decision (the clock is a counter: each takes 1)
    expect(r.decisionMs.length).toBeGreaterThanOrEqual(n);
    expect(r.decisionMs.every((t) => t === 1)).toBe(true);
  });

  it('one time per decision: a bot that scores after its first roll decides once a turn', () => {
    // Timmy with stopValue 0 scores at once (V + impatience ≥ 0 for him): 13 turns, 13 decisions
    const quick: Profile = { ...tema, base: { ...tema.base, stopValue: 0 } };
    expect(playMatch({ mode: 'classic', profile: quick, tables: null, runSeed: 1, observe: false }, 0, counter()).decisionMs).toHaveLength(13);
  });

  it('the default clock gives real times', async () => {
    const [r] = await new InProcessRunner().run({ mode: 'classic', profile: tema, tables: null, runSeed: 1, observe: false }, 0, 1);
    expect(r?.decisionMs.every((t) => Number.isFinite(t) && t >= 0)).toBe(true);
  });

  it('the same job and index play the same match; another index another', () => {
    const job: Job = { mode: 'classic', profile: magistr, tables: null, runSeed: 7, observe: false };
    expect(playMatch(job, 5, counter()).scores).toEqual(playMatch(job, 5, counter()).scores);
    expect(playMatch(job, 6, counter()).scores).not.toEqual(playMatch(job, 5, counter()).scores);
  });

  it.each(['classic', 'color'] as const)('%s: unobserved, the same match — only without what it tells the tables (017)', (mode) => {
    const job: Job = { mode, profile: magistr, tables: null, runSeed: 7, observe: true };
    const seen = playMatch(job, 2, counter());
    const unseen = playMatch({ ...job, observe: false }, 2, counter());
    expect(unseen.observations).toBeNull();
    expect({ ...unseen, observations: seen.observations }).toEqual(seen);
  });
});

describe('runTables — batches until the precision, iterations until the tables settle (§10.1)', () => {
  const base: TableRunOptions = {
    mode: 'classic',
    runSeed: 11,
    batch: 5,
    cap: 15,
    targets: { reserve: 100, upper: 1 },
    // at least three of five matches: a cell seen once has no half-width yet
    share: 0.5,
    k: 20,
    allowed: 0.05,
    maxIterations: 3,
  };

  it('loose targets: one batch per iteration, settled at the second, full tables', async () => {
    const progress: [number, number][] = [];
    const run = await runTables(new InProcessRunner(), base, (iteration, matches) => progress.push([iteration, matches]));
    expect(run.precise).toBe(true);
    expect(run.iterations.map((it) => [it.matches, it.settled])).toEqual([
      [5, false],
      [5, true],
    ]);
    expect(progress).toEqual([
      [1, 5],
      [2, 5],
    ]);
    // the data is a whole table for the rules
    expect(() => tablesFromData(classicRules, run.data)).not.toThrow();
  });

  it('the Magister plays the first iteration with the starting tables, each next with the last one’s; the mean is the matches’', async () => {
    const runner = new Recording();
    const run = await runTables(runner, base);
    const [first, second] = runner.calls;
    expect(first?.job).toMatchObject({ mode: 'classic', tables: null, runSeed: 11 });
    // the Magister without randomness (§10.1): T 0, no mood, no quirks, in either mode — otherwise himself
    const still = { temperature: 0, mood: { risk: 0, boxW: 0, bonusW: 0 }, quirks: [] };
    expect(first?.job.profile).toEqual({ ...magistr, id: 'magistr calm', base: { ...magistr.base, ...still }, classic: still, color: still });
    expect(second?.job.tables).not.toBeNull();
    expect(() => tablesFromData(classicRules, second?.job.tables ?? run.data)).not.toThrow();
    runner.calls.forEach((call, i) => {
      const mean = call.results.reduce((s, r) => s + r.grand, 0) / call.results.length;
      expect(run.iterations[i]?.meanGrand).toBeCloseTo(mean, 9);
    });
  });

  it('targets out of reach: each iteration stops at the cap and says so; at most the iterations asked for', async () => {
    // allowed 0: no cell may move at all, so it never settles — only the most iterations stop it
    const run = await runTables(new InProcessRunner(), { ...base, targets: { reserve: 0, upper: 0 }, allowed: 0, maxIterations: 2 });
    expect(run.precise).toBe(false);
    expect(run.iterations).toHaveLength(2);
    for (const it of run.iterations) {
      expect(it.matches).toBe(15);
      expect(it.unmet.length).toBeGreaterThan(0);
    }
  });

  it('Color: Color’s tables, with its colour boxes', async () => {
    const run = await runTables(new InProcessRunner(), { ...base, mode: 'color', batch: 2, cap: 2, share: 1, maxIterations: 1 });
    expect(() => tablesFromData(colorRules, run.data)).not.toThrow();
    // the first iteration has nothing to settle against: only the most iterations, 1, stops it
    expect(run.iterations).toHaveLength(1);
  });

  it('the same options give the same tables', async () => {
    const a = await runTables(new InProcessRunner(), base);
    const b = await runTables(new InProcessRunner(), base);
    expect(b.data).toEqual(a.data);
  });
});
