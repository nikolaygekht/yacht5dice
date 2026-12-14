import { describe, expect, it } from 'vitest';
import { parseArgs } from '../../src/args';

describe('the command line', () => {
  it('tables <mode>: §10.1’s defaults', () => {
    expect(parseArgs(['tables', 'color'])).toEqual({
      command: 'tables',
      mode: 'color',
      workers: null,
      options: {
        mode: 'color',
        runSeed: 2026,
        batch: 2000,
        cap: 50_000,
        targets: { reserve: 1, upper: 0.05 },
        share: 0.2,
        k: 20,
        allowed: 0.05,
        maxIterations: 5,
      },
    });
  });

  it('flags override: --seed, --batch, --cap, --workers', () => {
    const a = parseArgs(['tables', 'classic', '--seed', '7', '--batch', '500', '--cap', '4000', '--workers', '3']);
    expect(a).toMatchObject({ workers: 3, options: { runSeed: 7, batch: 500, cap: 4000 } });
  });

  it('effect flags: --batch, --cap (step 029)', () => {
    expect(parseArgs(['effect', 'classic', '--batch', '300', '--cap', '900'])).toMatchObject({ batch: 300, cap: 900 });
  });

  it('report flags: --batch, --cap, --workers', () => {
    expect(parseArgs(['report', 'color', '--batch', '500', '--cap', '900', '--workers', '2'])).toMatchObject({ batch: 500, cap: 900, workers: 2 });
  });

  it('0 is a whole number; a negative one is not', () => {
    expect(parseArgs(['tables', 'classic', '--seed', '0'])).toMatchObject({ options: { runSeed: 0 } });
    expect(() => parseArgs(['tables', 'classic', '--cap', '-5'])).toThrow(/--cap/);
  });

  it('a seed may be 0, but no run is empty: --batch, --workers, --turns at least 1, --cap at least 2 (CODEX-REVIEW #1, #6, #7)', () => {
    expect(() => parseArgs(['tables', 'classic', '--cap', '0'])).toThrow(/--cap/);
    expect(() => parseArgs(['effect', 'classic', '--cap', '1'])).toThrow(/--cap/); // one observation has no variance
    expect(parseArgs(['effect', 'classic', '--cap', '2'])).toMatchObject({ cap: 2 });
    expect(() => parseArgs(['tables', 'classic', '--batch', '0'])).toThrow(/--batch/);
    expect(() => parseArgs(['effect', 'classic', '--workers', '0'])).toThrow(/--workers/);
    expect(() => parseArgs(['combos', '--turns', '0'])).toThrow(/--turns/);
    expect(parseArgs(['combos', '--seed', '0'])).toMatchObject({ seed: 0 });
  });

  it('report <mode>: every profile until its mean is within ±2 points, batches of 1,000, cap 20,000', () => {
    expect(parseArgs(['report', 'classic', '--seed', '9'])).toEqual({
      command: 'report',
      mode: 'classic',
      workers: null,
      runSeed: 9,
      batch: 1000,
      cap: 20_000,
      halfWidth: 2,
      duels: { batch: 500, cap: 20_000, halfWidth: 0.02 },
    });
  });

  it('effect <mode>: the Magister with the standings against himself without, until ±1%, cap 50,000', () => {
    expect(parseArgs(['effect', 'color'])).toEqual({
      command: 'effect',
      mode: 'color',
      workers: null,
      runSeed: 2026,
      batch: 1000,
      cap: 50_000,
      halfWidth: 0.01,
    });
    expect(parseArgs(['effect', 'classic', '--cap', '2000'])).toMatchObject({ cap: 2000 });
  });

  it('check <mode>: solo to ±2 points, duels to their threshold or ±1%, the cost to 3 points or ±0.5, §8.10’s 100 ms', () => {
    expect(parseArgs(['check', 'color'])).toEqual({
      command: 'check',
      mode: 'color',
      workers: null,
      options: {
        mode: 'color',
        runSeed: 2026,
        solo: { batch: 1000, cap: 20_000, halfWidth: 2 },
        duels: { batch: 500, cap: 50_000, halfWidth: 0.01 },
        cost: { batch: 1000, cap: 50_000, halfWidth: 0.5, limit: 3 },
        budgetMs: 100,
      },
    });
    expect(parseArgs(['check', 'classic', '--seed', '7', '--workers', '4'])).toMatchObject({ workers: 4, options: { runSeed: 7 } });
  });

  it('combos: §12’s 200,000 turns a box', () => {
    expect(parseArgs(['combos'])).toEqual({ command: 'combos', seed: 2026, turns: 200_000 });
    expect(parseArgs(['combos', '--turns', '5000', '--seed', '4'])).toEqual({ command: 'combos', seed: 4, turns: 5000 });
  });

  it('refuses an unknown command, mode or flag, and a flag without a whole number', () => {
    expect(() => parseArgs([])).toThrow(/command/);
    expect(() => parseArgs(['dance'])).toThrow(/command/);
    expect(() => parseArgs(['tables', 'poker'])).toThrow(/mode/);
    expect(() => parseArgs(['tables', 'classic', '--speed', '3'])).toThrow(/--speed/);
    expect(() => parseArgs(['tables', 'classic', '--cap', 'many'])).toThrow(/--cap/);
    expect(() => parseArgs(['tables', 'classic', '--cap'])).toThrow(/--cap/);
  });
});

describe('parseArgs — dominance (step 013)', () => {
  it('500 duels per profile by default, --cap to change it', () => {
    expect(parseArgs(['dominance', 'color'])).toEqual({ command: 'dominance', mode: 'color', workers: null, runSeed: 2026, duels: 500 });
    expect(parseArgs(['dominance', 'classic', '--cap', '50', '--workers', '4'])).toMatchObject({ duels: 50, workers: 4 });
  });
});
