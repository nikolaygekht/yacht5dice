import { describe, expect, it } from 'vitest';
import { classicRules } from '@yacht/engine';
import type { Observations } from '../../src/observe';
import { Tally } from '../../src/tally';

/** One match's observations: Yacht open at 5 turns left ending with `yacht`, one upper state. */
const match = (yacht: number, made: boolean): Observations => ({
  reserve: [{ box: 'yacht', turnsLeft: 5, points: yacht }],
  upper: [{ openUpper: 0b000011, upperTotal: 55, made }],
});

describe('S4 — the tally: counts, means and 95% half-widths per cell', () => {
  const t = new Tally(classicRules);
  for (const [y, m] of [[0, true], [50, false], [50, true], [0, true]] as const) t.add(match(y, m));

  it('counts matches and observations', () => {
    expect(t.matches).toBe(4);
    expect(t.reserve('yacht', 5).count).toBe(4);
    expect(t.reserve('yacht', 6).count).toBe(0);
  });

  it('Reserve: the mean, and 1.96 × the sample σ / √n', () => {
    // 0, 50, 50, 0: mean 25; sample variance 4 × 625 / 3; half-width 1.96 × 28.8675 / 2
    const cell = t.reserve('yacht', 5);
    expect(cell.sum).toBe(100);
    expect(cell.mean).toBe(25);
    expect(cell.halfWidth).toBeCloseTo((1.96 * Math.sqrt(2500 / 3)) / 2, 12);
  });

  it('UpperTable: the share of matches that made the bonus, the same half-width over 1s and 0s', () => {
    // made, not, made, made: 3/4; sample variance (3 × 1/16 + 9/16) / 3 = 1/4
    const cell = t.upper(0b000011, 55);
    expect(cell.mean).toBe(0.75);
    expect(cell.halfWidth).toBeCloseTo((1.96 * 0.5) / 2, 12);
  });

  it('a cell seen fewer than twice has no half-width yet', () => {
    const one = new Tally(classicRules);
    one.add(match(50, true));
    expect(one.reserve('yacht', 5).halfWidth).toBe(Number.POSITIVE_INFINITY);
  });

  it('unmet: the cells visited by at least a share of the matches whose half-width is over the target', () => {
    // both cells are visited by every match; Reserve ±28.3 > 1, UpperTable ±0.49 > 0.05
    expect(t.unmet({ reserve: 1, upper: 0.05 }, 0.2)).toEqual(['Reserve[yacht][5]', 'UpperTable[3][55]']);
    expect(t.unmet({ reserve: 30, upper: 0.5 }, 0.2)).toEqual([]);
    // visited by every match, so a share of 1 still asks; above 1, nothing qualifies
    expect(t.unmet({ reserve: 1, upper: 0.05 }, 1.01)).toEqual([]);
  });

  it('"often": exactly the share counts — one match in five, at a share of 0.2', () => {
    const five = new Tally(classicRules);
    five.add(match(50, true));
    for (let i = 0; i < 4; i++) five.add({ reserve: [], upper: [] });
    // seen once of five: often at 0.2; one observation, so no half-width yet
    expect(five.unmet({ reserve: 1, upper: 0.05 }, 0.2)).toEqual(['Reserve[yacht][5]', 'UpperTable[3][55]']);
  });

  it('a share of 0 still asks only about the cells some match saw', () => {
    expect(t.unmet({ reserve: 1, upper: 0.05 }, 0)).toEqual(['Reserve[yacht][5]', 'UpperTable[3][55]']);
  });

  it('a half-width exactly at the target is met', () => {
    const exact = { reserve: t.reserve('yacht', 5).halfWidth, upper: t.upper(0b000011, 55).halfWidth };
    expect(t.unmet(exact, 0.2)).toEqual([]);
  });

  it('the last cell of each box (turns left = N) and each box apart', () => {
    const two = new Tally(classicRules);
    for (const v of [10, 30]) two.add({ reserve: [{ box: 'aces', turnsLeft: 13, points: v }, { box: 'twos', turnsLeft: 1, points: 0 }], upper: [] });
    expect(two.reserve('aces', 13)).toMatchObject({ count: 2, sum: 40, mean: 20 });
    expect(two.reserve('twos', 1)).toMatchObject({ count: 2, sum: 0 });
    // two observations are enough for a half-width: 1.96 × σ(10, 30) / √2
    expect(two.reserve('aces', 13).halfWidth).toBeCloseTo((1.96 * Math.sqrt(200)) / Math.SQRT2, 12);
    expect(two.unmet({ reserve: 1, upper: 0.05 }, 0.2)).toEqual(['Reserve[aces][13]']);
  });

  it('an empty cell: no observations, mean 0', () => {
    expect(t.reserve('chance', 9)).toEqual({ count: 0, sum: 0, mean: 0, halfWidth: Number.POSITIVE_INFINITY });
  });
});
