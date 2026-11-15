import { describe, expect, it } from 'vitest';
import { classicTables } from '../../../src/bot/data/classic';
import { colorTables } from '../../../src/bot/data/color';
import { startingTables, tablesFromData, type TableData } from '../../../src/bot/tables';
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
    // §12, measured in step 006: a Flush of one colour 17.4%, Color Full House 72.9%
    expect(t.reserve('blueFlush', 2)).toBeCloseTo(35 * 0.174, 12);
    expect(t.reserve('colorFullHouse', 2)).toBeCloseTo(15 * 0.729, 12);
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

describe('S2 — measured tables as data (§10.1)', () => {
  /** Classic data: Reserve rising by box and turns left, UpperTable = (mask + total) / 1000. */
  const data = (): TableData => ({
    reserve: Object.fromEntries(
      classicRules.boxes.map((box, b) => [box, Array.from({ length: 14 }, (_, n) => (n <= 1 ? 0 : b * 100 + n))]),
    ),
    upper: Array.from({ length: 64 }, (_, mask) => Array.from({ length: 63 }, (_, total) => (mask + total) / 1000)),
  });
  const t = tablesFromData(classicRules, data());

  it('Reserve by box and turns left; 0 on the last turn', () => {
    expect(t.reserve('aces', 13)).toBe(13);
    expect(t.reserve('chance', 2)).toBe(1202);
    expect(t.reserve('yacht', 1)).toBe(0);
  });

  it('UpperTable by open boxes and total; the bonus certain at the threshold and above', () => {
    expect(t.pBonus(0b101010, 40)).toBeCloseTo((42 + 40) / 1000, 12);
    expect(t.pBonus(0b111111, 0)).toBeCloseTo(63 / 1000, 12);
    expect(t.pBonus(0b000001, 63)).toBe(1);
    expect(t.pBonus(0, 90)).toBe(1);
  });

  it('refuses data of the wrong shape, naming what is wrong', () => {
    const noYacht = data();
    delete (noYacht.reserve as Record<string, unknown>).yacht;
    expect(() => tablesFromData(classicRules, noYacht)).toThrow(/yacht/);
    const short = data();
    (short.reserve as Record<string, number[]>).aces = [0, 0, 1];
    expect(() => tablesFromData(classicRules, short)).toThrow(/aces/);
    const fewRows = { ...data(), upper: data().upper.slice(0, 32) };
    expect(() => tablesFromData(classicRules, fewRows)).toThrow(RangeError);
    const shortRow = { ...data(), upper: data().upper.map((row, mask) => (mask === 40 ? row.slice(1) : row)) };
    expect(() => tablesFromData(classicRules, shortRow)).toThrow(/UpperTable/);
    // Color: 17 turns, so 18 values a box — and its colour boxes too
    const classicBoxesOnly: TableData = {
      reserve: Object.fromEntries(classicRules.boxes.map((box) => [box, new Array<number>(18).fill(0)])),
      upper: data().upper,
    };
    expect(() => tablesFromData(colorRules, classicBoxesOnly)).toThrow(/redFlush/);
  });
});

describe('S6 — the measured tables the engine ships (§10.1)', () => {
  it.each([
    ['Classic', classicRules, classicTables],
    ['Color', colorRules, colorTables],
  ] as const)('%s: whole, within each box’s range, the bonus chance non-decreasing in the total', (_name, rules, data) => {
    const t = tablesFromData(rules, data);
    const n = rules.boxes.length;
    for (const box of rules.boxes) {
      expect(t.reserve(box, 1)).toBe(0);
      // never below 0, never above the most any box scores (Yacht, 50)
      for (let left = 2; left <= n; left++) {
        expect(t.reserve(box, left)).toBeGreaterThanOrEqual(0);
        expect(t.reserve(box, left)).toBeLessThanOrEqual(50);
      }
    }
    for (let mask = 0; mask < 64; mask++) {
      for (let total = 0; total < 63; total++) {
        const p = t.pBonus(mask, total);
        expect(p).toBeGreaterThanOrEqual(0);
        expect(p).toBeLessThanOrEqual(1);
        if (total > 0) expect(p).toBeGreaterThanOrEqual(t.pBonus(mask, total - 1));
      }
    }
  });
});
