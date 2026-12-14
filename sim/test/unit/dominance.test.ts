import { describe, expect, it } from 'vitest';
import type { DieValue } from '@yacht/engine';
import { dominates, judge, rerolled, type Distribution } from '../../src/dominance';

const d = (faces: string): DieValue[] => [...faces].map((f) => ({ face: Number(f) as DieValue['face'], color: 0 }));
const six = [1, 2, 3, 4, 5, 6].map((f) => ({ face: f as DieValue['face'], color: 0 as const }));
const fives = (dice: readonly DieValue[]) => 5 * dice.filter((x) => x.face === 5).length;
const certain = (v: number): Distribution => ({ values: [v], probs: [1] });

describe('rerolled — the outcome distribution of a hold, by brute force over the rerolled dice', () => {
  it('keeping 5 5 and rolling three: Fives is 10 + 5 × Binomial(3, 1/6) (§3)', () => {
    const dist = rerolled(d('55331'), 0b00011, six, fives);
    // P(0) = 125/216, P(1) = 75/216, P(2) = 15/216, P(3) = 1/216
    expect(dist.values).toEqual([10, 15, 20, 25]);
    expect(dist.probs.map((p) => p * 216)).toEqual([125, 75, 15, 1].map((n) => expect.closeTo(n, 9)));
  });

  it('keeping all five is certain', () => {
    expect(rerolled(d('55331'), 0b11111, six, fives)).toEqual(certain(10));
  });

  it('keeping 6 6 6 6 and rolling one, for Chance: 25 to 30, a sixth each — every die read (step 029)', () => {
    const chance = (dice: readonly DieValue[]) => dice.reduce((s, x) => s + x.face, 0);
    const dist = rerolled(d('66661'), 0b01111, six, chance);
    expect(dist.values).toEqual([25, 26, 27, 28, 29, 30]);
    expect(dist.probs).toEqual(dist.values.map(() => expect.closeTo(1 / 6, 12)));
  });
});

describe('dominates — first-order stochastic dominance, strict somewhere', () => {
  it('keeping 5 5 and rolling three dominates keeping 5 5 3 and rolling two, for Fives (D-036)', () => {
    const keep55 = rerolled(d('55331'), 0b00011, six, fives);
    const keep553 = rerolled(d('55331'), 0b00111, six, fives);
    expect(dominates(keep55, keep553)).toBe(true);
    expect(dominates(keep553, keep55)).toBe(false);
  });

  it('nothing dominates itself; crossing tails dominate neither way', () => {
    const safe = certain(10);
    const gamble: Distribution = { values: [0, 30], probs: [0.5, 0.5] };
    expect(dominates(safe, safe)).toBe(false);
    expect(dominates(safe, gamble)).toBe(false);
    expect(dominates(gamble, safe)).toBe(false);
  });

  it('a certain 12 dominates a gamble between 5 and 12', () => {
    expect(dominates(certain(12), { values: [5, 12], probs: [0.3, 0.7] })).toBe(true);
  });
});

describe('judge — the chosen option against every other', () => {
  it('names the chosen dominated, and the points the best dominating option has over it in the mean', () => {
    const options = [
      { key: 'keep 553', dist: rerolled(d('55331'), 0b00111, six, fives) },
      { key: 'keep 55', dist: rerolled(d('55331'), 0b00011, six, fives) },
      { key: 'score fives', dist: certain(10) },
    ];
    const verdict = judge(options, 'keep 553');
    expect(verdict.dominated).toBe(true);
    // means: keep 55 → 10 + 2.5, keep 553 → 10 + 5/3
    expect(verdict.lost).toBeCloseTo(2.5 - 5 / 3, 9);
    expect(judge(options, 'keep 55')).toEqual({ dominated: false, lost: 0 });
  });

  it('judges the option named, wherever it stands; an unknown one is an error (step 029)', () => {
    const options = [
      { key: 'keep 55', dist: rerolled(d('55331'), 0b00011, six, fives) },
      { key: 'keep 553', dist: rerolled(d('55331'), 0b00111, six, fives) },
    ];
    expect(judge(options, 'keep 553').dominated).toBe(true);
    expect(() => judge(options, 'keep 5')).toThrow(/keep 5/);
  });
});
