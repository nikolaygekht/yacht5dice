import { describe, expect, it } from 'vitest';
import { DEFAULT_SETUP, type Setup } from '../../src/menu/setup';
import type { MatchRecord } from '../../src/save/record';
import {
  MENU,
  answerClear,
  answerSettings,
  askClear,
  askSettings,
  back,
  cancelStart,
  chooseMode,
  chooseName,
  chooseOpponent,
  choosePlayers,
  chooseRules,
  continueMatch,
  highScores,
  opponents,
  playOpponent,
  rulesScreen,
  settings,
  showOpponent,
  showRules,
  matchOf,
  menu,
  newGame,
  next,
  start,
  type Screen,
} from '../../src/navigation';

const solo: Setup = { ...DEFAULT_SETUP, mode: 'freeGame', rules: 'color', opponent: 'tema' };
const battle: Setup = { ...DEFAULT_SETUP, mode: 'battle', rules: 'classic', opponent: 'iris' };
const fresh = (setup: Setup = DEFAULT_SETUP, step: 'modeRules' | 'opponent' = 'modeRules', asking = false): Screen => ({ kind: 'newGame', step, setup, asking });
const playing = (setup: Setup = battle, from: MatchRecord | null = null): Screen => ({ kind: 'match', setup, from });
const kept: MatchRecord = { format: 1, setup: solo, seed: 3, acts: [{ kind: 'roll', keep: 0 }] };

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
    expect(start(fresh(battle), false)).toEqual(playing(battle));
    expect(start(fresh(battle, 'opponent'), false)).toEqual(playing(battle));
    expect(start(fresh(solo), false)).toEqual(playing(solo));
  });

  it('while a match is kept, Start asks first; Start again plays, Cancel goes back (D-047)', () => {
    const asked = start(fresh(battle, 'opponent'), true);
    expect(asked).toEqual(fresh(battle, 'opponent', true));
    expect(start(asked, true)).toEqual(playing(battle));
    expect(cancelStart(asked)).toEqual(fresh(battle, 'opponent'));
    expect(cancelStart(fresh())).toEqual(fresh());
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
      expect(start(screen, true)).toBe(screen);
      expect(cancelStart(screen)).toBe(screen);
    }
  });
});

describe('navigation — the match, kept (D-047)', () => {
  it('a match named by the address is a new one', () => {
    expect(matchOf(solo)).toEqual(playing(solo));
  });

  it('Menu goes straight back, mid-match or at its end: the match is kept', () => {
    expect(menu(playing())).toBe(MENU);
  });

  it('Continue opens the kept match, with its own setup', () => {
    expect(continueMatch(MENU, kept)).toEqual(playing(solo, kept));
  });

  it('Menu acts only in a match, Continue only on the menu', () => {
    const screen = fresh();
    expect(menu(MENU)).toBe(MENU);
    expect(menu(screen)).toBe(screen);
    expect(continueMatch(screen, kept)).toBe(screen);
  });
});

describe('navigation — the high scores (D-048)', () => {
  const scores = (asking = false): Screen => ({ kind: 'scores', asking });

  it('High scores opens from the menu, and Back returns to it', () => {
    expect(highScores(MENU)).toEqual(scores());
    expect(back(scores())).toEqual(MENU);
  });

  it('Clear asks first; either answer returns to the high scores', () => {
    expect(askClear(scores())).toEqual(scores(true));
    expect(answerClear(scores(true))).toEqual(scores());
  });

  it('nowhere else do they act', () => {
    for (const screen of [fresh(), playing()]) {
      expect(highScores(screen)).toBe(screen);
      expect(askClear(screen)).toBe(screen);
      expect(answerClear(screen)).toBe(screen);
    }
    expect(answerClear(scores())).toEqual(scores());
    expect(askClear(MENU)).toBe(MENU);
  });
});

describe('navigation — the opponents (D-050)', () => {
  it('Opponents opens from the menu on the first of the roster; another is shown; Back returns', () => {
    expect(opponents(MENU)).toEqual({ kind: 'opponents', shown: 'tema' });
    expect(showOpponent(opponents(MENU), 'margo')).toEqual({ kind: 'opponents', shown: 'margo' });
    expect(back({ kind: 'opponents', shown: 'iris' })).toEqual(MENU);
  });

  it('Battle → and Duplicate → open the new game on that mode, against the one shown', () => {
    const at: Screen = { kind: 'opponents', shown: 'magistr' };
    expect(playOpponent(at, 'battle')).toEqual(fresh({ ...DEFAULT_SETUP, mode: 'battle', opponent: 'magistr' }));
    expect(playOpponent(at, 'duplicate')).toEqual(fresh({ ...DEFAULT_SETUP, mode: 'duplicate', opponent: 'magistr' }));
  });

  it('nowhere else do they act', () => {
    for (const screen of [fresh(), playing()]) {
      expect(opponents(screen)).toBe(screen);
      expect(showOpponent(screen, 'margo')).toBe(screen);
      expect(playOpponent(screen, 'battle')).toBe(screen);
    }
  });
});

describe('navigation — Settings (D-051)', () => {
  const at = (asking: 'scores' | 'results' | 'match' | null = null): Screen => ({ kind: 'settings', asking });

  it('Settings opens from the menu; Back returns', () => {
    expect(settings(MENU)).toEqual(at());
    expect(back(at())).toEqual(MENU);
  });

  it('each clearing asks first; either answer returns to Settings', () => {
    for (const what of ['scores', 'results', 'match'] as const) {
      expect(askSettings(at(), what)).toEqual(at(what));
      expect(answerSettings(at(what))).toEqual(at());
    }
  });

  it('nowhere else do they act', () => {
    for (const screen of [fresh(), playing()]) {
      expect(settings(screen)).toBe(screen);
      expect(askSettings(screen, 'scores')).toBe(screen);
      expect(answerSettings(screen)).toBe(screen);
    }
    expect(answerSettings(at())).toEqual(at());
  });
});

describe('navigation — the rules (D-052)', () => {
  it('Rules opens from the menu on Classic; the switch shows Color; Back returns', () => {
    expect(rulesScreen(MENU)).toEqual({ kind: 'rules', rules: 'classic' });
    expect(showRules(rulesScreen(MENU), 'color')).toEqual({ kind: 'rules', rules: 'color' });
    expect(back({ kind: 'rules', rules: 'color' })).toEqual(MENU);
  });

  it('nowhere else do they act', () => {
    for (const screen of [fresh(), playing()]) {
      expect(rulesScreen(screen)).toBe(screen);
      expect(showRules(screen, 'color')).toBe(screen);
    }
  });
});

// step 029: each question's answer acts on its own screen only
describe('a question answered acts only on its own screen', () => {
  const scoresAsking: Screen = { kind: 'scores', asking: true };
  const newGameAsking = { ...newGame(MENU), asking: true } as Screen;

  it('Settings’ answer leaves the high scores’ question; theirs leaves the new game’s; the new game’s Cancel leaves the high scores’', () => {
    expect(answerSettings(scoresAsking)).toBe(scoresAsking);
    expect(answerClear(newGameAsking)).toBe(newGameAsking);
    expect(cancelStart(scoresAsking)).toBe(scoresAsking);
  });

  it('Next moves on from mode and rules only — not from the opponent already shown, nor elsewhere', () => {
    const atOpponent = next(chooseMode(newGame(MENU), 'battle'));
    expect(atOpponent).toMatchObject({ kind: 'newGame', step: 'opponent' });
    expect(next(atOpponent)).toBe(atOpponent);
  });

  it('Settings with no question open: its answer changes nothing', () => {
    const quiet = settings(MENU);
    expect(answerSettings(quiet)).toBe(quiet);
  });
});
