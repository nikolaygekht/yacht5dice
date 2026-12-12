import { describe, expect, it } from 'vitest';
import { firstSeat } from '../../../src/match/order';

describe('firstSeat — who moves first (GAME-DESIGN §7.1)', () => {
  it('the same seed gives the same seat', () => {
    for (const seed of [0, 1, 20261211, 0xffffffff]) expect(firstSeat(seed, 2)).toBe(firstSeat(seed, 2));
  });

  it('gives a seat in range; one seat moves first alone', () => {
    for (let seed = 0; seed < 200; seed += 1) {
      expect(firstSeat(seed, 1)).toBe(0);
      const two = firstSeat(seed, 2);
      expect(two === 0 || two === 1).toBe(true);
    }
  });

  it('is fair between two: over 10,000 seeds each seat first in 50 % ± 1.5 % (3σ of a fair coin, σ = 0.5 %)', () => {
    const SEEDS = 10_000;
    let first = 0;
    for (let seed = 0; seed < SEEDS; seed += 1) first += firstSeat(seed, 2) === 0 ? 1 : 0;
    expect(Math.abs(first / SEEDS - 0.5)).toBeLessThanOrEqual(0.015);
  });

  it('refuses a seat count that is not a positive integer', () => {
    for (const seats of [0, -1, 1.5]) expect(() => firstSeat(1, seats)).toThrow(RangeError);
  });

  it('refuses more seats than 2³² instead of drawing for ever (CODEX-REVIEW #9)', () => {
    expect(() => firstSeat(123, 2 ** 32 + 1)).toThrow(RangeError);
  });
});
