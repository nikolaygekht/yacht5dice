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
    ): ProfileParams => ({ horizon, reserveW, bonusW, risk, boxW, colorAwareness, impatience, stopValue, tieBreak, tableAwareness: NaN, riskMax: NaN, temperature: NaN, cutoffK: NaN, endgameT: NaN, mood: { risk: NaN, boxW: NaN, bonusW: NaN }, quirks: [] });
    // §9.1's standings rows: tableAwareness by character, riskMax 0.5 for all until calibration
    const standings = (r: ProfileParams, i: number): ProfileParams => ({ ...r, tableAwareness: [0, 0, 0, 0.3, 0.3, 1, 0.5][i] ?? NaN, riskMax: 0.5 });
    // §9.1's randomness rows and §9.2's quirks; cutoffK 3 and endgameT 0.3 for all (§8.6)
    const T = [4, 2, 3, 1.5, 1, 0.8, 0.5];
    const MOOD = [[0.1, 0.15, 0], [0.1, 0.1, 0.2], [0.2, 0.15, 0.1], [0.1, 0.1, 0.2], [0.1, 0.1, 0.2], [0.1, 0.1, 0.2], [0.05, 0.05, 0.1]];
    const QUIRKS: ProfileParams['quirks'][] = [
      [{ id: 'tema.colourful', p: 0.3 }, { id: 'tema.chanceJustInCase', p: 0.4 }],
      [{ id: 'zina.yachtFrivolous', p: 0.5 }],
      [{ id: 'lekha.bigOrNothing', p: 0.6 }, { id: 'lekha.luckySixes', p: 0.4 }],
      [{ id: 'iris.colourOverNumbers', p: 0.3 }],
      [{ id: 'fedor.missedFlush', p: 0.5 }],
      [],
      [],
    ];
    const character = (r: ProfileParams, i: number): ProfileParams => {
      const [risk = NaN, boxW = NaN, bonusW = NaN] = MOOD[i] ?? [];
      return { ...standings(r, i), temperature: T[i] ?? NaN, cutoffK: 3, endgameT: 0.3, mood: { risk, boxW, bonusW }, quirks: QUIRKS[i] ?? [] };
    };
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
    ].map(character));
  });
});
