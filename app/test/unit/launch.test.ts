import { describe, expect, it } from 'vitest';
import { classicRules, colorRules } from '@yacht/engine';
import { parseLaunch, rulesConfig } from '../../src/launch';

describe('parseLaunch', () => {
  it('reads the rules and the seed from the query', () => {
    expect(parseLaunch('?rules=color&seed=12345')).toEqual({ start: 'match', rules: 'color', seed: 12345, opponent: null, duplicate: false, debug: false });
    expect(parseLaunch('?seed=7&rules=classic')).toEqual({ start: 'match', rules: 'classic', seed: 7, opponent: null, duplicate: false, debug: false });
  });

  it('with nothing asked, opens the menu; Classic with no seed chosen', () => {
    expect(parseLaunch('')).toEqual({ start: 'menu', rules: 'classic', seed: null, opponent: null, duplicate: false, debug: false });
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

describe('parseLaunch — the opponent and debugging (step 012)', () => {
  it.each(['tema', 'zina', 'lekha', 'iris', 'fedor', 'margo', 'magistr'])('reads the opponent %s', (id) => {
    expect(parseLaunch(`?opponent=${id}`).opponent).toBe(id);
  });

  it.each(['', 'Margo', 'bob', 'margo2', 'constructor'])('refuses the opponent %j: a solo game', (id) => {
    expect(parseLaunch(`?opponent=${id}`).opponent).toBeNull();
  });

  it('turns debugging on for ?debug, with or without a value (D-033)', () => {
    expect(parseLaunch('?debug').debug).toBe(true);
    expect(parseLaunch('?opponent=margo&debug=1').debug).toBe(true);
    expect(parseLaunch('?opponent=margo').debug).toBe(false);
  });
});

describe('parseLaunch — the menu or a match (D-041)', () => {
  it.each(['?rules=color', '?seed=7', '?opponent=margo', '?rules=foo', '?opponent=bob&debug'])('%s names a match: it opens directly', (query) => {
    expect(parseLaunch(query).start).toBe('match');
  });

  it.each(['', '?', '?debug', '?foo=1'])('%j names none: the menu', (query) => {
    expect(parseLaunch(query).start).toBe('menu');
  });

  it('debug alone opens the menu with debugging on', () => {
    expect(parseLaunch('?debug')).toEqual({ start: 'menu', rules: 'classic', seed: null, opponent: null, duplicate: false, debug: true });
  });
});

describe('parseLaunch — Duplicate (step 016)', () => {
  it('mode=duplicate asks for a Duplicate; anything else does not', () => {
    expect(parseLaunch('?opponent=margo&mode=duplicate').duplicate).toBe(true);
    for (const query of ['?opponent=margo', '?opponent=margo&mode=battle', '?mode=Duplicate']) expect(parseLaunch(query).duplicate).toBe(false);
  });
});

describe('rulesConfig', () => {
  it('gives each name its rules config', () => {
    expect(rulesConfig('classic')).toBe(classicRules);
    expect(rulesConfig('color')).toBe(colorRules);
  });
});
