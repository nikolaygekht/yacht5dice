import { describe, expect, it } from 'vitest';
import { standings } from '../../../src/match/standings';
import { classicRules } from '../../../src/rules/config';
import { card } from '../../support/card';

/** A card whose grand total is `grand`: everything in Chance (no bonus applies). */
const scoring = (grand: number) => card(classicRules, { chance: grand });

describe('M6 — standings by grand total (§2.2)', () => {
  it('distinct totals: places in order of total, highest first', () => {
    expect(standings([scoring(20), scoring(30), scoring(10)])).toEqual([
      { seat: 1, grand: 30, place: 1 },
      { seat: 0, grand: 20, place: 2 },
      { seat: 2, grand: 10, place: 3 },
    ]);
  });

  it('a tie for first: both first, the next is third (1, 1, 3)', () => {
    expect(standings([scoring(10), scoring(30), scoring(30)])).toEqual([
      { seat: 1, grand: 30, place: 1 },
      { seat: 2, grand: 30, place: 1 },
      { seat: 0, grand: 10, place: 3 },
    ]);
  });

  it('a tie in the middle: 1, 2, 2, 4', () => {
    expect(standings([scoring(5), scoring(20), scoring(30), scoring(20)])).toEqual([
      { seat: 2, grand: 30, place: 1 },
      { seat: 1, grand: 20, place: 2 },
      { seat: 3, grand: 20, place: 2 },
      { seat: 0, grand: 5, place: 4 },
    ]);
  });

  it('all equal: all first', () => {
    expect(standings([scoring(7), scoring(7)]).map((s) => s.place)).toEqual([1, 1]);
  });

  it('counts the bonuses: the grand total, not the boxes', () => {
    // upper 63 → +35: grand 98 beats a Chance of 97
    const upper = card(classicRules, { aces: 3, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 18 });
    expect(standings([scoring(97), upper]).map((s) => s.seat)).toEqual([1, 0]);
  });
});
