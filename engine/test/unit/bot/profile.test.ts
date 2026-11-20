import { describe, expect, it } from 'vitest';
import { checkParams, modeOf, resolve, type Profile, type ProfileParams } from '../../../src/bot/profile';
import { classicRules, colorRules } from '../../../src/rules/config';

const base: ProfileParams = {
  horizon: 1,
  reserveW: 0.5,
  bonusW: 1,
  risk: 0,
  boxW: { yacht: 1.5, chance: 0.5 },
  colorAwareness: 1,
  impatience: 0,
  stopValue: null,
  tieBreak: 'lowestReserve',
  tableAwareness: 0,
  riskMax: 0.5,
};

describe('profiles (§8.6)', () => {
  it('the mode of a rules config', () => {
    expect(modeOf(classicRules)).toBe('classic');
    expect(modeOf(colorRules)).toBe('color');
  });

  it('resolves to the base where the mode has no overrides', () => {
    expect(resolve({ id: 'x', homeMode: null, base }, colorRules)).toEqual(base);
  });

  it("resolves to the base with the mode's overrides — box weights merged box by box", () => {
    const p: Profile = {
      id: 'x',
      homeMode: 'classic',
      base,
      classic: { horizon: 2, boxW: { chance: 1.2, aces: 0.8 } },
      color: { horizon: 0 },
    };
    expect(resolve(p, classicRules)).toEqual({
      ...base,
      horizon: 2,
      boxW: { yacht: 1.5, chance: 1.2, aces: 0.8 },
    });
    expect(resolve(p, colorRules)).toEqual({ ...base, horizon: 0 });
  });

  it('accepts the ends of every range', () => {
    for (const p of [
      { horizon: 0, reserveW: 0, bonusW: 0, risk: -0.5, colorAwareness: 0, impatience: 0, tableAwareness: 0, riskMax: -0.5 },
      { horizon: 2, reserveW: 1, bonusW: 1.5, risk: 0.5, colorAwareness: 1, impatience: 15, tableAwareness: 1, riskMax: 0.5 },
    ] as const) {
      expect(() => checkParams({ ...base, ...p })).not.toThrow();
    }
  });

  it.each([
    ['horizon', { horizon: 3 }],
    ['reserveW', { reserveW: -0.1 }],
    ['reserveW', { reserveW: 1.1 }],
    ['bonusW', { bonusW: 1.6 }],
    ['risk', { risk: -0.6 }],
    ['risk', { risk: 0.6 }],
    ['colorAwareness', { colorAwareness: 1.5 }],
    ['impatience', { impatience: 16 }],
    ['tableAwareness', { tableAwareness: -0.1 }],
    ['tableAwareness', { tableAwareness: 1.1 }],
    ['riskMax', { riskMax: 0.6 }],
    // a ceiling below the bot's own appetite (§8.6: riskMax is risk…0.5)
    ['riskMax', { risk: 0.2, riskMax: 0.1 }],
    ['impatience', { impatience: Number.NaN }],
    ['boxW', { boxW: { yacht: -1 } }],
    ['stopValue', { stopValue: -5 }],
    ['tieBreak', { tieBreak: ['chance', 'chance'] }],
  ] as const)('refuses %s out of range: %j', (name, bad) => {
    expect(() => checkParams({ ...base, ...bad } as ProfileParams)).toThrow(new RegExp(name));
  });
});
