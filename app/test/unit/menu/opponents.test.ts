import { describe, expect, it } from 'vitest';
import { opponentCards } from '../../../src/menu/opponents';

// GAME-DESIGN §9's table, written here by hand — not read from the roster under test.
const TIERS = {
  classic: ['basic', 'basic', 'basic', 'basic', 'strong', 'strong', 'top'],
  color: ['basic', 'basic', 'basic', 'strong', 'basic', 'strong', 'top'],
};

describe('opponentCards — the opponents as the menus show them (D-041)', () => {
  it('lists the seven in the roster’s order', () => {
    expect(opponentCards('classic').map((c) => c.id)).toEqual(['tema', 'zina', 'lekha', 'iris', 'fedor', 'margo', 'magistr']);
  });

  it.each(['classic', 'color'] as const)('gives each one’s tier in %s as GAME-DESIGN §9', (rules) => {
    expect(opponentCards(rules).map((c) => c.tier)).toEqual(TIERS[rules]);
  });
});
