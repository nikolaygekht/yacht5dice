import { describe, expect, it } from 'vitest';
import { classicRules, colorRules } from '@yacht/engine';
import { parseLaunch, rulesConfig } from '../../src/launch';

describe('parseLaunch', () => {
  it('reads the rules and the seed from the query', () => {
    expect(parseLaunch('?rules=color&seed=12345')).toEqual({ rules: 'color', seed: 12345 });
    expect(parseLaunch('?seed=7&rules=classic')).toEqual({ rules: 'classic', seed: 7 });
  });

  it('with nothing asked, plays Classic with no seed chosen', () => {
    expect(parseLaunch('')).toEqual({ rules: 'classic', seed: null });
  });

  it('accepts the whole seed range, 0 to 2^32 - 1 (Match)', () => {
    expect(parseLaunch('?seed=0').seed).toBe(0);
    expect(parseLaunch('?seed=4294967295').seed).toBe(4294967295);
  });

  it.each(['abc', '-1', '4294967296', '1.5', '1e3', '0x10', ' 7', '', '99999999999999999999'])(
    'refuses the seed %j and leaves it to the seed source',
    (seed) => {
      expect(parseLaunch(`?seed=${encodeURIComponent(seed)}`).seed).toBeNull();
    },
  );

  it.each(['foo', 'Color', ''])('refuses the rules %j and plays Classic', (rules) => {
    expect(parseLaunch(`?rules=${rules}`).rules).toBe('classic');
  });
});

describe('rulesConfig', () => {
  it('gives each name its rules config', () => {
    expect(rulesConfig('classic')).toBe(classicRules);
    expect(rulesConfig('color')).toBe(colorRules);
  });
});
