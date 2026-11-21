import { describe, expect, it } from 'vitest';
import { checkParams, checkProfile, modeOf, resolve, type Profile, type ProfileParams } from '../../../src/bot/profile';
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
  temperature: 0,
  cutoffK: 3,
  endgameT: 0.3,
  mood: { risk: 0, boxW: 0, bonusW: 0 },
  quirks: [],
};

const BASIC = { classic: 'basic', color: 'basic' } as const;

describe('profiles (§8.6)', () => {
  it('the mode of a rules config', () => {
    expect(modeOf(classicRules)).toBe('classic');
    expect(modeOf(colorRules)).toBe('color');
  });

  it('resolves to the base where the mode has no overrides', () => {
    expect(resolve({ id: 'x', homeMode: null, tier: BASIC, base }, colorRules)).toEqual(base);
  });

  it("resolves to the base with the mode's overrides — box weights merged box by box", () => {
    const p: Profile = {
      id: 'x',
      homeMode: 'classic',
      tier: BASIC,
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
      { horizon: 0, reserveW: 0, bonusW: 0, risk: -0.5, colorAwareness: 0, impatience: 0, tableAwareness: 0, riskMax: -0.5,
        temperature: 0, cutoffK: 0.1, endgameT: 0, mood: { risk: 0, boxW: 0, bonusW: 0 } },
      { horizon: 2, reserveW: 1, bonusW: 1.5, risk: 0.5, colorAwareness: 1, impatience: 15, tableAwareness: 1, riskMax: 0.5,
        temperature: 5, cutoffK: 10, endgameT: 1, mood: { risk: 0.2, boxW: 0.15, bonusW: 0.3 },
        quirks: [{ id: 'tema.colourful', p: 1 }, { id: 'fedor.missedFlush', p: 0 }] },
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
    ['temperature', { temperature: 5.5 }],
    ['cutoffK', { cutoffK: 0 }],
    ['cutoffK', { cutoffK: 11 }],
    ['endgameT', { endgameT: 1.2 }],
    ['mood.risk', { mood: { risk: 0.3, boxW: 0, bonusW: 0 } }],
    ['mood.boxW', { mood: { risk: 0, boxW: 0.2, bonusW: 0 } }],
    ['mood.bonusW', { mood: { risk: 0, boxW: 0, bonusW: 0.4 } }],
    ['quirk', { quirks: [{ id: 'tema.colourful', p: 1.5 }] }],
    ['quirk', { quirks: [{ id: 'nobody.knows', p: 0.5 }] }],
    ['quirk', { quirks: [{ id: 'tema.colourful', p: 0.5 }, { id: 'tema.colourful', p: 0.2 }] }],
    ['impatience', { impatience: Number.NaN }],
    ['boxW', { boxW: { yacht: -1 } }],
    ['stopValue', { stopValue: -5 }],
    ['tieBreak', { tieBreak: ['chance', 'chance'] }],
  ] as const)('refuses %s out of range: %j', (name, bad) => {
    expect(() => checkParams({ ...base, ...bad } as ProfileParams)).toThrow(new RegExp(name));
  });
});

describe('K2 — no gross errors for a strong or top bot (§10.3, D-020)', () => {
  // T 4 with cutoffK 3: layer 1 may choose 12 points below the best
  const loose: Profile = { id: 'loose', homeMode: null, tier: BASIC, base: { ...base, temperature: 4 } };

  it('a basic bot may choose beyond 10 points from the best', () => {
    expect(() => checkProfile(loose)).not.toThrow();
  });

  it('a strong or top one may not — in the mode where it is', () => {
    expect(() => checkProfile({ ...loose, tier: { classic: 'basic', color: 'strong' } })).toThrow(/loose is strong in color: cutoffK × T is at most 10, not 12/);
    expect(() => checkProfile({ ...loose, tier: { classic: 'top', color: 'basic' } })).toThrow(/top in classic/);
  });

  it('exactly 10 is allowed; a mode override counts', () => {
    expect(() => checkProfile({ ...loose, tier: { classic: 'strong', color: 'strong' }, base: { ...base, temperature: 2, cutoffK: 5 } })).not.toThrow();
    expect(() => checkProfile({ ...loose, tier: { classic: 'strong', color: 'basic' }, classic: { temperature: 1 } })).not.toThrow();
    expect(() => checkProfile({ ...loose, tier: { classic: 'basic', color: 'strong' }, classic: { temperature: 1 } })).toThrow(/strong in color/);
  });

  it('out-of-range parameters in either mode are refused', () => {
    expect(() => checkProfile({ ...loose, color: { horizon: 3 as never } })).toThrow(/horizon/);
  });
});
