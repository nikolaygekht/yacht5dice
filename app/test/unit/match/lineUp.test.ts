import { describe, expect, it } from 'vitest';
import { Match, battle, classicRules, duplicate, firstSeat, freeGame, roster } from '@yacht/engine';
import { OPPONENTS, inTurnOrder, lineUpFor, modeRules, profileOf, seatKinds, type LineUp } from '../../../src/match/lineUp';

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
    expect(modeRules('duplicate')).toBe(duplicate);
  });
});

describe('inTurnOrder — who moves first (GAME-DESIGN §7.1–7.3)', () => {
  const anna = { kind: 'person', name: 'Anna' } as const;
  const ben = { kind: 'person', name: 'Ben' } as const;
  const twoPeople: LineUp = { mode: 'freeGame', seats: [anna, ben] };

  it('face to face, the engine’s draw for the seed puts its seat first', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const expected = firstSeat(seed, 2) === 0 ? [anna, ben] : [ben, anna];
      expect(inTurnOrder(twoPeople, seed).seats).toEqual(expected);
    }
  });

  it('both orders happen over the seeds', () => {
    const firsts = new Set(Array.from({ length: 50 }, (_, seed) => inTurnOrder(twoPeople, seed).seats[0]));
    expect(firsts).toEqual(new Set([anna, ben]));
  });

  it('with a bot, and alone, the line-up is as it was: the person first', () => {
    for (const lineUp of [lineUpFor('margo'), { ...lineUpFor('margo'), mode: 'duplicate' as const }, lineUpFor(null)]) {
      for (const seed of [0, 1, 2, 3]) expect(inTurnOrder(lineUp, seed)).toBe(lineUp);
    }
  });

  it('two people are a line-up the engine’s Free game allows', () => {
    expect(() => new Match({ rules: classicRules, mode: freeGame, lineUp: seatKinds(twoPeople), seed: 1 })).not.toThrow();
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
