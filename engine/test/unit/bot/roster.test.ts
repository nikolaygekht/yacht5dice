import { describe, expect, it } from 'vitest';
import { checkParams, resolve, type Horizon, type ProfileParams } from '../../../src/bot/profile';
import { roster } from '../../../src/bot/roster';
import { classicRules, colorRules } from '../../../src/rules/config';

describe('the roster (§9, §9.1)', () => {
  it('seven opponents, weakest first', () => {
    expect(roster.map((p) => p.id)).toEqual(['tema', 'zina', 'lekha', 'iris', 'fedor', 'margo', 'magistr']);
  });

  it('every profile is valid in both modes', () => {
    for (const p of roster) {
      expect(() => checkParams(resolve(p, classicRules))).not.toThrow();
      expect(() => checkParams(resolve(p, colorRules))).not.toThrow();
    }
  });

  it('horizons per mode as §9.1 sets them (classic / color)', () => {
    const horizons = roster.map((p) => `${resolve(p, classicRules).horizon}/${resolve(p, colorRules).horizon}`);
    expect(horizons).toEqual(['0/0', '1/1', '1/2', '1/2', '2/1', '2/2', '2/2']);
  });

  it('home modes as §9 sets them', () => {
    expect(roster.map((p) => p.homeMode)).toEqual(['color', 'classic', 'color', 'color', 'classic', 'classic', null]);
  });

  it('every Classic parameter as the §9.1 table sets it', () => {
    const flushes = (w: number) => ({ redFlush: w, greenFlush: w, blueFlush: w, colorFullHouse: w });
    const row = (
      horizon: Horizon,
      reserveW: number,
      bonusW: number,
      risk: number,
      boxW: ProfileParams['boxW'],
      colorAwareness: number,
      impatience: number,
      stopValue: number | null,
      tieBreak: ProfileParams['tieBreak'],
    ): ProfileParams => ({ horizon, reserveW, bonusW, risk, boxW, colorAwareness, impatience, stopValue, tieBreak, tableAwareness: NaN, riskMax: NaN });
    // §9.1's standings rows: tableAwareness by character, riskMax 0.5 for all until calibration
    const standings = (r: ProfileParams, i: number): ProfileParams => ({ ...r, tableAwareness: [0, 0, 0, 0.3, 0.3, 1, 0.5][i] ?? NaN, riskMax: 0.5 });
    expect(roster.map((p) => resolve(p, classicRules))).toEqual([
      // Timmy: upper bottom-up, then lower in order
      row(0, 0, 0, 0, {}, 1, 10, 20, [
        'sixes', 'fives', 'fours', 'threes', 'twos', 'aces',
        'threeOfAKind', 'fourOfAKind', 'fullHouse', 'smallStraight', 'largeStraight', 'yacht', 'chance',
      ]),
      // Mrs. Pemberton
      row(1, 0.8, 1.5, -0.4, { yacht: 0.5, largeStraight: 0.8, aces: 1.3, twos: 1.3, chance: 1.2 }, 0.3, 3, null, [
        'chance', 'yacht', 'fourOfAKind',
      ]),
      // Lenny All-In
      row(
        1, 0.4, 0.5, 0.5,
        { yacht: 1.6, largeStraight: 1.3, aces: 0.6, twos: 0.6, chance: 0.7, ...flushes(1.3) },
        1, 0, null, ['aces', 'twos', 'threes', 'chance'],
      ),
      // Iris, Old Frank, Margo: tie-break as the Magister's
      row(1, 0.9, 0.9, 0.1, flushes(1.3), 1, 0, null, 'lowestReserve'),
      row(2, 1, 1.1, -0.1, {}, 0.2, 0, null, 'lowestReserve'),
      row(2, 1, 1, 0, {}, 0.9, 0, null, 'lowestReserve'),
      // The Magister
      row(2, 1, 1, 0, {}, 1, 0, null, 'lowestReserve'),
    ].map(standings));
  });
});
