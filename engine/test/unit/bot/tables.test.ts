import { describe, expect, it } from 'vitest';
import { startingTables } from '../../../src/bot/tables';
import { classicRules, colorRules, type RulesConfig } from '../../../src/rules/config';

const ALL_UPPER = 0b111111;
const only = (face: number) => 1 << (face - 1);

describe('starting tables — rough estimates until the simulator (DESIGN §Starting tables)', () => {
  const t = startingTables(colorRules);

  it('no reserve on the last turn', () => {
    for (const box of colorRules.boxes) expect(t.reserve(box, 1)).toBe(0);
  });

  it('fixed-value boxes: value × the chance to make it in the turns after this one', () => {
    expect(t.reserve('largeStraight', 2)).toBeCloseTo(40 * 0.25, 12);
    expect(t.reserve('largeStraight', 3)).toBeCloseTo(40 * (1 - 0.75 * 0.75), 12);
    expect(t.reserve('yacht', 4)).toBeCloseTo(50 * (1 - 0.954 * 0.954 * 0.954), 12);
    expect(t.reserve('fullHouse', 2)).toBeCloseTo(25 * 0.35, 12);
    expect(t.reserve('smallStraight', 2)).toBeCloseTo(30 * 0.59, 12);
    expect(t.reserve('blueFlush', 2)).toBeCloseTo(35 * 0.1, 12);
    expect(t.reserve('colorFullHouse', 2)).toBeCloseTo(15 * 0.3, 12);
  });

  it('point values come from the rules config', () => {
    const rules: RulesConfig = { ...classicRules, points: { ...classicRules.points, largeStraight: 45 } };
    expect(startingTables(rules).reserve('largeStraight', 2)).toBeCloseTo(45 * 0.25, 12);
  });

  it('sum boxes: a constant while a turn is left', () => {
    expect(t.reserve('aces', 2)).toBeCloseTo(2.11, 12);
    expect(t.reserve('sixes', 13)).toBeCloseTo(12.66, 12);
    expect(t.reserve('threeOfAKind', 5)).toBe(15);
    expect(t.reserve('fourOfAKind', 5)).toBe(6);
    expect(t.reserve('chance', 5)).toBe(22);
  });

  it('upper bonus: certain at 63, impossible out of reach, linear around par', () => {
    expect(t.pBonus(0, 63)).toBe(1);
    expect(t.pBonus(ALL_UPPER, 70)).toBe(1);
    expect(t.pBonus(0, 62)).toBe(0);
    // Sixes open, 32 so far: 32 + 30 = 62 < 63 — out of reach
    expect(t.pBonus(only(6), 32)).toBe(0);
    // Aces open, 58 so far: 58 + 5 = 63 — just in reach; par 61 → 0.4
    expect(t.pBonus(only(1), 58)).toBeCloseTo(0.4, 12);
    // Sixes open, 45 so far: par 45 + 18 = 63 → 0.5
    expect(t.pBonus(only(6), 45)).toBeCloseTo(0.5, 12);
    // the start: par 63 → 0.5
    expect(t.pBonus(ALL_UPPER, 0)).toBeCloseTo(0.5, 12);
    // Fives and Sixes open, 40 so far: par 40 + 33 = 73 → 0.5 + 10/20 = 1
    expect(t.pBonus(only(5) | only(6), 40)).toBe(1);
    // Aces open, 61: par 64 → 0.55
    expect(t.pBonus(only(1), 61)).toBeCloseTo(0.55, 12);
    // Sixes open, 34: reachable (64), par 52 → clamped at 0
    expect(t.pBonus(only(6), 34)).toBe(0);
  });
});
