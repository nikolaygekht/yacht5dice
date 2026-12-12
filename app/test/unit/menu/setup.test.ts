import { describe, expect, it } from 'vitest';
import { OPPONENTS } from '../../../src/match/lineUp';
import { DEFAULT_SETUP, MODES, againstBot, isAvailable, lineUpOf, nameOf, type Setup } from '../../../src/menu/setup';

const free = (over: Partial<Setup> = {}): Setup => ({ ...DEFAULT_SETUP, mode: 'freeGame', ...over });

describe('setup — a new game’s choice (D-041, D-042)', () => {
  it('opens on a Battle in Classic against Timmy, the roster’s first; Free game solo, no names typed', () => {
    expect(DEFAULT_SETUP).toEqual({ mode: 'battle', rules: 'classic', opponent: 'tema', players: 'solo', names: ['', ''] });
  });

  it('shows the three modes, all of them available now (016)', () => {
    expect(MODES.map((m) => m.id)).toEqual(['freeGame', 'battle', 'duplicate']);
    for (const mode of ['freeGame', 'battle', 'duplicate'] as const) expect(isAvailable(mode)).toBe(true);
  });

  it('Battle and Duplicate are against a bot; Free game is not (D-042)', () => {
    expect([againstBot('freeGame'), againstBot('battle'), againstBot('duplicate')]).toEqual([false, true, true]);
  });

  it('Free game solo is the person alone, whoever was chosen to fight', () => {
    expect(lineUpOf(free({ opponent: 'margo' }))).toEqual({ mode: 'freeGame', seats: [{ kind: 'person' }] });
  });

  it('Free game face to face is two named people, in the order typed', () => {
    expect(lineUpOf(free({ players: 'faceToFace', names: ['Anna', 'Ben'] }))).toEqual({
      mode: 'freeGame',
      seats: [{ kind: 'person', name: 'Anna' }, { kind: 'person', name: 'Ben' }],
    });
  });

  it.each(OPPONENTS)('a Battle and a Duplicate against %s: the person first, then the bot (§7.2, §7.3)', (opponent) => {
    for (const mode of ['battle', 'duplicate'] as const) {
      expect(lineUpOf({ ...DEFAULT_SETUP, mode, opponent, players: 'faceToFace' })).toEqual({
        mode,
        seats: [{ kind: 'person' }, { kind: 'bot', id: opponent }],
      });
    }
  });
});

describe('nameOf — the name a person plays under (D-042, layer 3)', () => {
  it('as typed, trimmed', () => {
    expect(nameOf(free({ names: ['  Anna ', 'Ben'] }), 0)).toBe('Anna');
  });

  it('empty or only spaces: "Player 1", "Player 2"', () => {
    expect(nameOf(free({ names: ['', '   '] }), 0)).toBe('Player 1');
    expect(nameOf(free({ names: ['', '   '] }), 1)).toBe('Player 2');
  });

  it('longer than 16: cut to 16', () => {
    expect(nameOf(free({ names: ['Bartholomew the Great', ''] }), 0)).toBe('Bartholomew the');
  });
});
