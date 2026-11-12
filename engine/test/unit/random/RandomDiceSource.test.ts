import { describe, expect, it } from 'vitest';
import type { DieValue } from '../../../src/dice/Die';
import type { DiceSource } from '../../../src/dice/DiceSource';
import { RandomDiceSource } from '../../../src/random/RandomDiceSource';
import { createRng } from '../../../src/random/rng';
import { CRITICAL_0_1_PERCENT, chiSquare } from '../../support/chiSquare';

function dice(seed: number, n: number): DieValue[] {
  const source: DiceSource = new RandomDiceSource(createRng(seed));
  return Array.from({ length: n }, () => source.dieFor(1, 0));
}

// Fixed seeds: the tests are deterministic. A failure means the generator or the mapping changed —
// never replace a seed with one that passes (step 002 PLAN.md, Risks).
const SEEDS = [1, 20261112, 4_000_000_007];
const N = 1_800_000;

describe.each(SEEDS)('dice from seed %i', (seed) => {
  const sample = dice(seed, N);

  it('G4 — every face equally likely', () => {
    const counts = [0, 0, 0, 0, 0, 0];
    for (const d of sample) counts[d.face - 1]++;
    expect(chiSquare(counts)).toBeLessThan(CRITICAL_0_1_PERCENT.df5);
  });

  it('G5 — every face-and-colour pair equally likely', () => {
    const counts = new Array<number>(18).fill(0);
    for (const d of sample) counts[(d.face - 1) * 3 + d.color]++;
    expect(chiSquare(counts)).toBeLessThan(CRITICAL_0_1_PERCENT.df17);
  });

  it('G6 — each die independent of the one before', () => {
    const counts = new Array<number>(36).fill(0);
    for (let i = 1; i < sample.length; i++) {
      const prev = sample[i - 1];
      const cur = sample[i];
      if (prev && cur) counts[(prev.face - 1) * 6 + (cur.face - 1)]++;
    }
    expect(chiSquare(counts)).toBeLessThan(CRITICAL_0_1_PERCENT.df35);
  });
});

describe('G7 — neighbouring seeds give unrelated games', () => {
  it('the first die of seeds 0…59,999 is uniform', () => {
    const counts = [0, 0, 0, 0, 0, 0];
    for (let seed = 0; seed < 60_000; seed++) counts[dice(seed, 1)[0].face - 1]++;
    expect(chiSquare(counts)).toBeLessThan(CRITICAL_0_1_PERCENT.df5);
  });
});

describe('G3 — a match never repeats', () => {
  it("seeds 0…999 each give a different match's worth of dice (17 turns × 3 rolls × 5 dice)", () => {
    const matches = new Set<string>();
    for (let seed = 0; seed < 1000; seed++) {
      matches.add(
        dice(seed, 255)
          .map((d) => `${d.face}${d.color}`)
          .join(''),
      );
    }
    expect(matches.size).toBe(1000);
  });
});

describe('mapping a draw to a die', () => {
  it('gives every face 1…6 and every colour 0…2', () => {
    const sample = dice(5, 1000);
    expect(new Set(sample.map((d) => d.face))).toEqual(new Set([1, 2, 3, 4, 5, 6]));
    expect(new Set(sample.map((d) => d.color))).toEqual(new Set([0, 1, 2]));
  });
});
