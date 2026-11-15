import { describe, expect, it } from 'vitest';
import { classicRules, type BotTables } from '@yacht/engine';
import { estimate, settled } from '../../src/estimate';
import { Tally } from '../../src/tally';

const TARGETS = { reserve: 1, upper: 0.05 };

/** A prior: Reserve 10 everywhere, UpperTable 0.5 everywhere. */
const prior: BotTables = { reserve: () => 10, pBonus: () => 0.5 };

function tally(): Tally {
  const t = new Tally(classicRules);
  for (const [yacht, made55, made60] of [[0, true, false], [50, false, true], [50, true, true], [0, true, true]] as const) {
    t.add({
      reserve: [{ box: 'yacht', turnsLeft: 5, points: yacht }],
      upper: [
        { openUpper: 0b000011, upperTotal: 55, made: made55 },
        { openUpper: 0b000011, upperTotal: 60, made: made60 },
      ],
    });
  }
  return t;
}

describe('S4 — the estimate: data where there is plenty, the rough estimate where there is not (§10.1)', () => {
  const data = estimate(classicRules, tally(), prior, 20);

  it('Reserve: (Σ + k × prior) / (n + k)', () => {
    // (0 + 50 + 50 + 0 + 20 × 10) / (4 + 20)
    expect(data.reserve.yacht?.[5]).toBeCloseTo(300 / 24, 12);
  });

  it('an unvisited cell is the prior; turns left 0 and 1 are 0', () => {
    expect(data.reserve.chance?.[7]).toBe(10);
    expect(data.reserve.yacht?.[1]).toBe(0);
    expect(data.reserve.yacht?.[0]).toBe(0);
    expect(data.reserve.yacht).toHaveLength(14);
  });

  it('UpperTable: the same blend, then non-decreasing in the total for each set of open boxes', () => {
    // 55: (3 + 20 × 0.5) / 24 = 13/24 ; 60: (3 + 10) / 24 = 13/24 — equal, fine
    expect(data.upper[0b000011]?.[55]).toBeCloseTo(13 / 24, 12);
    expect(data.upper[0b000011]?.[60]).toBeCloseTo(13 / 24, 12);
    // 56…59 unvisited: the prior 0.5 would dip below 13/24 — raised to it
    expect(data.upper[0b000011]?.[57]).toBeCloseTo(13 / 24, 12);
    // 54 and below stay the prior
    expect(data.upper[0b000011]?.[54]).toBe(0.5);
    expect(data.upper).toHaveLength(64);
    expect(data.upper[0]).toHaveLength(63);
  });

  it('settled: no more often-visited cells moved beyond the two runs’ combined interval than noise moves', () => {
    const t = tally();
    const run = (shift: number) => ({ data: estimate(classicRules, t, { reserve: () => 10 + shift, pBonus: () => 0.5 }, 20), tally: t });
    // the Yacht cell: ±28.3 in each run, so √2 × 28.3 ≈ ±40.0 between two
    // moved by 20 × 40 / 24 ≈ 33.3 — within it (the old rule, its own ±28.3, called this unsettled)
    expect(settled(run(0), run(40), 0.2, 0.05, TARGETS)).toBe(true);
    // moved by 20 × 50 / 24 ≈ 41.7 — beyond: one of the three often-visited cells, 33% > 5%
    expect(settled(run(0), run(50), 0.2, 0.05, TARGETS)).toBe(false);
    // a share of 0: still only the cells some match saw — the thousands never seen do not water it down
    expect(settled(run(0), run(50), 0, 0.05, TARGETS)).toBe(false);
  });

  it('settled: one cell in twenty beyond its interval is what noise does — exactly the 5% allowed', () => {
    // 20 Reserve cells (Yacht and Chance, 2…11 turns left), each 0 or 50 in four matches
    const t = new Tally(classicRules);
    for (const v of [0, 50, 50, 0]) {
      t.add({
        reserve: (['yacht', 'chance'] as const).flatMap((box) =>
          Array.from({ length: 10 }, (_, i) => ({ box, turnsLeft: i + 2, points: v })),
        ),
        upper: [],
      });
    }
    const one = (shift: number) => ({
      data: estimate(classicRules, t, { reserve: (b, n) => (b === 'yacht' && n === 5 ? 10 + shift : 10), pBonus: () => 0.5 }, 20),
      tally: t,
    });
    expect(settled(one(0), one(100), 0.2, 0.05, TARGETS)).toBe(true);
  });

  it('settled: a move beyond the noise but within the precision asked for does not count', () => {
    // a cell seen four times with the same 20 points: no spread, so any move is beyond the noise
    const t = new Tally(classicRules);
    for (let i = 0; i < 4; i++) t.add({ reserve: [{ box: 'fours', turnsLeft: 9, points: 20 }], upper: [] });
    const shifted = (shift: number) => ({
      data: estimate(classicRules, t, { reserve: () => 10 + shift, pBonus: () => 0.5 }, 20),
      tally: t,
    });
    // moved 20 × 1.2 / 24 = 1.0 point: within ±1 — settled; 20 × 2.4 / 24 = 2.0: not
    expect(settled(shifted(0), shifted(1.2), 0.2, 0.05, TARGETS)).toBe(true);
    expect(settled(shifted(0), shifted(2.4), 0.2, 0.05, TARGETS)).toBe(false);
  });

  it('settled: a rarely seen cell does not count, however far it moved', () => {
    // Yacht at 5 turns left seen in 2 matches of 20, both 50 (no spread) — below the share of 0.2
    const t = new Tally(classicRules);
    for (let i = 0; i < 2; i++) t.add({ reserve: [{ box: 'yacht', turnsLeft: 5, points: 50 }], upper: [] });
    for (let i = 0; i < 18; i++) t.add({ reserve: [], upper: [] });
    const run = (shift: number) => ({ data: estimate(classicRules, t, { reserve: () => 10 + shift, pBonus: () => 0.5 }, 20), tally: t });
    expect(settled(run(0), run(500), 0.2, 0.05, TARGETS)).toBe(true);
    // at a share of 0.1 it is often enough, and its move counts
    expect(settled(run(0), run(500), 0.1, 0.05, TARGETS)).toBe(false);
  });

  it('settled: UpperTable counts too', () => {
    // an upper cell always made (no spread), the only often-visited cell: a move beyond ±0.05 counts
    const sure = new Tally(classicRules);
    for (let i = 0; i < 4; i++) sure.add({ reserve: [], upper: [{ openUpper: 0b000011, upperTotal: 55, made: true }] });
    const certain = (p: number) => ({ data: estimate(classicRules, sure, { reserve: () => 10, pBonus: () => p }, 20), tally: sure });
    // (4 + 20 p) / 24: p 0.5 → 0.9 moves it by 20 × 0.4 / 24 ≈ 0.33 > 0.05 — the only often cell
    expect(settled(certain(0.5), certain(0.9), 0.2, 0.05, TARGETS)).toBe(false);
  });
});
