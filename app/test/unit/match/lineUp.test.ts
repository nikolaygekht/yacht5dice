import { describe, expect, it } from 'vitest';
import { Match, battle, classicRules, freeGame, roster } from '@yacht/engine';
import { OPPONENTS, lineUpFor, modeRules, profileOf, seatKinds } from '../../../src/match/lineUp';

describe('lineUpFor', () => {
  it('with no opponent: the solo Free game, the person alone (§7.1)', () => {
    expect(lineUpFor(null)).toEqual({ mode: 'freeGame', seats: [{ kind: 'person' }] });
  });

  it('with an opponent: a Battle, the person first, then the bot (§7.2)', () => {
    expect(lineUpFor('margo')).toEqual({ mode: 'battle', seats: [{ kind: 'person' }, { kind: 'bot', id: 'margo' }] });
  });

  it('gives the engine a line-up its mode allows', () => {
    for (const lineUp of [lineUpFor(null), lineUpFor('lekha')]) {
      expect(() => new Match({ rules: classicRules, mode: modeRules(lineUp.mode), lineUp: seatKinds(lineUp), seed: 1 })).not.toThrow();
    }
    expect(seatKinds(lineUpFor('lekha'))).toEqual(['human', 'bot']);
  });
});

describe('modeRules', () => {
  it('resolves each mode once, to the engine’s', () => {
    expect(modeRules('freeGame')).toBe(freeGame);
    expect(modeRules('battle')).toBe(battle);
  });
});

describe('the opponents', () => {
  it('are the roster, in its order (GAME-DESIGN §9)', () => {
    expect([...OPPONENTS]).toEqual(roster.map((p) => p.id));
  });

  it('each names its own profile', () => {
    for (const id of OPPONENTS) expect(profileOf(id).id).toBe(id);
  });
});
