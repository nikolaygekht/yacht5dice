import { describe, expect, it } from 'vitest';
import { decode, encode, enumerate, outcomes } from '../../../src/bot/outcomes';

const of = (k: number, counts: number[]) => enumerate(k).find((o) => o.counts.join('') === counts.join(''))?.p;

describe('B2 — reroll outcomes (§8.4)', () => {
  it('one outcome per multiset: 1, 6, 21, 56, 126, 252 for k = 0…5', () => {
    expect([0, 1, 2, 3, 4, 5].map((k) => enumerate(k).length)).toEqual([1, 6, 21, 56, 126, 252]);
  });

  it('each outcome has k dice, and no multiset twice', () => {
    for (const k of [0, 1, 2, 3, 4, 5]) {
      const all = enumerate(k);
      for (const o of all) {
        expect(o.counts).toHaveLength(6);
        expect(o.counts.reduce((a, b) => a + b, 0)).toBe(k);
      }
      expect(new Set(all.map((o) => o.counts.join(''))).size).toBe(all.length);
    }
  });

  it('the probabilities of each k sum to 1', () => {
    for (const k of [0, 1, 2, 3, 4, 5]) {
      expect(enumerate(k).reduce((s, o) => s + o.p, 0)).toBeCloseTo(1, 12);
    }
  });

  it('k = 2 by hand: a pair 1/36, two different faces 2/36', () => {
    expect(of(2, [0, 0, 0, 2, 0, 0])).toBe(1 / 36);
    expect(of(2, [1, 0, 0, 0, 0, 1])).toBe(2 / 36);
  });

  it('k = 5: five of a kind 1/7776, a straight 120/7776, a full house 10/7776', () => {
    expect(of(5, [0, 0, 5, 0, 0, 0])).toBe(1 / 7776);
    expect(of(5, [1, 1, 1, 1, 1, 0])).toBe(120 / 7776);
    expect(of(5, [0, 3, 0, 0, 2, 0])).toBe(10 / 7776);
  });

  it('outcomes(k) is enumerate(k), computed once', () => {
    for (const k of [0, 1, 2, 3, 4, 5]) {
      expect(outcomes(k)).toEqual(enumerate(k));
      expect(outcomes(k)).toBe(outcomes(k));
    }
  });

  it('k = 0: holding everything, one certain outcome', () => {
    expect(enumerate(0)).toEqual([{ counts: [0, 0, 0, 0, 0, 0], code: 0, p: 1 }]);
  });
});

describe('a multiset as one number', () => {
  it('encode and decode are inverse; codes add like the multisets they stand for', () => {
    expect(encode([0, 0, 0, 0, 0, 0])).toBe(0);
    expect(encode([1, 0, 0, 0, 0, 0])).toBe(1);
    expect(encode([0, 2, 0, 0, 0, 3])).toBe(2 * 6 + 3 * 7776);
    for (const o of outcomes(5)) expect(decode(o.code)).toEqual(o.counts);
    for (const o of outcomes(3)) expect(o.code).toBe(encode(o.counts));
    expect(encode([2, 0, 0, 1, 0, 0]) + encode([0, 1, 0, 0, 0, 1])).toBe(encode([2, 1, 0, 1, 0, 1]));
  });
});
