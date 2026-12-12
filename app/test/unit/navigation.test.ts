import { describe, expect, it } from 'vitest';
import { DEFAULT_SETUP, type Setup } from '../../src/menu/setup';
import {
  MENU,
  back,
  chooseMode,
  chooseName,
  chooseOpponent,
  choosePlayers,
  chooseRules,
  leave,
  matchOf,
  menu,
  newGame,
  next,
  start,
  stay,
  type Screen,
} from '../../src/navigation';

const solo: Setup = { ...DEFAULT_SETUP, mode: 'freeGame', rules: 'color', opponent: 'tema' };
const battle: Setup = { ...DEFAULT_SETUP, mode: 'battle', rules: 'classic', opponent: 'iris' };
const fresh = (setup: Setup = DEFAULT_SETUP, step: 'modeRules' | 'opponent' = 'modeRules'): Screen => ({ kind: 'newGame', step, setup });
const playing = (setup: Setup = battle, leaving = false): Screen => ({ kind: 'match', setup, leaving });

describe('navigation — from the menu (D-041)', () => {
  it('New game opens on the defaults', () => {
    expect(newGame(MENU)).toEqual(fresh());
  });

  it('an opponent on the menu opens a Battle against them', () => {
    expect(newGame(MENU, 'margo')).toEqual(fresh({ ...DEFAULT_SETUP, mode: 'battle', opponent: 'margo' }));
  });

  it('nowhere else does New game act', () => {
    for (const screen of [fresh(), playing()]) expect(newGame(screen)).toBe(screen);
  });
});

describe('navigation — the new game (P-4)', () => {
  it('chooses the mode, the rules and the opponent', () => {
    const chosen = chooseOpponent(chooseRules(chooseMode(fresh(), 'battle'), 'color'), 'fedor');
    expect(chosen).toEqual(fresh({ ...DEFAULT_SETUP, mode: 'battle', rules: 'color', opponent: 'fedor' }));
  });

  it('keeps the opponent while Free game is chosen', () => {
    const away = chooseMode(chooseOpponent(fresh(), 'margo'), 'freeGame');
    expect(chooseMode(away, 'battle')).toEqual(fresh({ ...DEFAULT_SETUP, opponent: 'margo' }));
  });

  it('Duplicate can be chosen (016)', () => {
    expect(chooseMode(fresh(solo), 'duplicate')).toEqual(fresh({ ...solo, mode: 'duplicate' }));
  });

  it('Free game: solo or face to face, and the two names as typed, cut to 16 (D-042)', () => {
    const f2f = choosePlayers(fresh(solo), 'faceToFace');
    expect(f2f).toEqual(fresh({ ...solo, players: 'faceToFace' }));
    const named = chooseName(chooseName(f2f, 0, 'Anna'), 1, 'Bartholomew the Great');
    expect(named).toEqual(fresh({ ...solo, players: 'faceToFace', names: ['Anna', 'Bartholomew the '] }));
  });

  it('a phone’s Next goes to the opponent for a Battle or a Duplicate, not for Free game', () => {
    expect(next(fresh(battle))).toEqual(fresh(battle, 'opponent'));
    expect(next(fresh({ ...battle, mode: 'duplicate' }))).toEqual(fresh({ ...battle, mode: 'duplicate' }, 'opponent'));
    const free = fresh(solo);
    expect(next(free)).toBe(free);
    const there = fresh(battle, 'opponent');
    expect(next(there)).toBe(there);
  });

  it('Back goes from the opponent to mode and rules, and from there to the menu', () => {
    expect(back(fresh(battle, 'opponent'))).toEqual(fresh(battle));
    expect(back(fresh(battle))).toBe(MENU);
  });

  it('Start plays the setup chosen, from either step', () => {
    expect(start(fresh(battle))).toEqual(playing(battle));
    expect(start(fresh(battle, 'opponent'))).toEqual(playing(battle));
    expect(start(fresh(solo))).toEqual(playing(solo));
  });

  it('none of the new game’s moves act outside it', () => {
    for (const screen of [MENU, playing()]) {
      expect(chooseMode(screen, 'freeGame')).toBe(screen);
      expect(chooseRules(screen, 'color')).toBe(screen);
      expect(chooseOpponent(screen, 'zina')).toBe(screen);
      expect(choosePlayers(screen, 'faceToFace')).toBe(screen);
      expect(chooseName(screen, 0, 'Anna')).toBe(screen);
      expect(next(screen)).toBe(screen);
      expect(back(screen)).toBe(screen);
      expect(start(screen)).toBe(screen);
    }
  });
});

describe('navigation — leaving the match (D-041)', () => {
  it('a match named by the address starts with no question open', () => {
    expect(matchOf(solo)).toEqual(playing(solo));
  });

  it('Menu mid-match asks first; Stay keeps the match, Leave goes to the menu', () => {
    const asked = menu(playing(), false);
    expect(asked).toEqual(playing(battle, true));
    expect(stay(asked)).toEqual(playing());
    expect(leave(asked)).toBe(MENU);
  });

  it('Menu once the match is over goes straight back', () => {
    expect(menu(playing(), true)).toBe(MENU);
  });

  it('Stay and Leave do nothing with no question open', () => {
    const screen = playing();
    expect(stay(screen)).toBe(screen);
    expect(leave(screen)).toBe(screen);
    expect(stay(MENU)).toBe(MENU);
    expect(leave(MENU)).toBe(MENU);
  });

  it('Menu acts only in a match', () => {
    expect(menu(MENU, false)).toBe(MENU);
    const screen = fresh();
    expect(menu(screen, true)).toBe(screen);
  });
});
