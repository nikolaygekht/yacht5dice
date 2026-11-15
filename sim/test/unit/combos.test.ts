import { describe, expect, it } from 'vitest';
import { classicRules, colorRules } from '@yacht/engine';
import { makeChance } from '../../src/combos';

describe('S7 — §12: the chance to make a box in one turn, playing only for it with the naive hold', () => {
  it('a Flush of one colour: each die becomes that colour within three rolls with 1 − (2/3)³ — (19/27)⁵ ≈ 0.1726', () => {
    const c = makeChance(colorRules, 'redFlush', 20_000, 1);
    expect(c.turns).toBe(20_000);
    // σ of the share ≈ √(0.17 × 0.83 / 20,000) ≈ 0.0027; the seed is fixed, so this is not flaky
    expect(Math.abs(c.share - (19 / 27) ** 5)).toBeLessThan(4 * 0.0027);
    expect(c.halfWidth).toBeCloseTo(1.96 * Math.sqrt((c.share * (1 - c.share)) / 20_000), 12);
  });

  it('a box made every turn (Chance) — exactly 1, over exactly the turns asked for', () => {
    expect(makeChance(classicRules, 'chance', 10, 1)).toEqual({ turns: 10, share: 1, halfWidth: 0 });
  });

  it('the same seed gives the same share; Yacht in Classic is §12’s ≈ 4.6%', () => {
    expect(makeChance(classicRules, 'yacht', 5_000, 3).share).toBe(makeChance(classicRules, 'yacht', 5_000, 3).share);
    expect(makeChance(classicRules, 'yacht', 20_000, 3).share).toBeCloseTo(0.046, 1);
  });
});
