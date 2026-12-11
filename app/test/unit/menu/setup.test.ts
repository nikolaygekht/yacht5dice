import { describe, expect, it } from 'vitest';
import { OPPONENTS } from '../../../src/match/lineUp';
import { DEFAULT_SETUP, MODES, isAvailable, lineUpOf } from '../../../src/menu/setup';

describe('setup — a new game’s choice (D-041)', () => {
  it('opens on a Battle in Classic against Timmy, the roster’s first', () => {
    expect(DEFAULT_SETUP).toEqual({ mode: 'battle', rules: 'classic', opponent: 'tema' });
  });

  it('shows the three modes; Duplicate cannot be chosen yet (D-040)', () => {
    expect(MODES.map((m) => m.id)).toEqual(['freeGame', 'battle', 'duplicate']);
    expect(isAvailable('freeGame')).toBe(true);
    expect(isAvailable('battle')).toBe(true);
    expect(isAvailable('duplicate')).toBe(false);
  });

  it('Free game is the person alone, whoever was chosen to fight', () => {
    expect(lineUpOf({ mode: 'freeGame', rules: 'color', opponent: 'margo' })).toEqual({ mode: 'freeGame', seats: [{ kind: 'person' }] });
  });

  it.each(OPPONENTS)('a Battle against %s: the person first, then the bot (GAME-DESIGN §7.2)', (opponent) => {
    expect(lineUpOf({ mode: 'battle', rules: 'classic', opponent })).toEqual({
      mode: 'battle',
      seats: [{ kind: 'person' }, { kind: 'bot', id: opponent }],
    });
  });
});
