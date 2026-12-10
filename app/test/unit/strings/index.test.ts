import { describe, expect, it } from 'vitest';
import { colorRules } from '@yacht/engine';
import { OPPONENTS } from '../../../src/match/lineUp';
import { boxHint, boxName, modeName, opponentName, t } from '../../../src/strings';

describe('t', () => {
  it('gives the game its name (D-004)', () => {
    expect(t('app.title')).toBe('Yacht Dice Game');
  });
});

describe('t with parameters', () => {
  it('fills each {name} and leaves an unknown one as it is', () => {
    expect(t('match.turn', { round: 3, rounds: 13 })).toBe('Turn 3 / 13');
    expect(t('match.turn', { round: 3 })).toBe('Turn 3 / {rounds}');
  });
});

describe('boxHint', () => {
  it('takes the points from the rules config, not from the text (GAME-DESIGN §6.2)', () => {
    const rules = { ...colorRules, points: { ...colorRules.points, fullHouse: 26, flush: 36 } };
    expect(boxHint('fullHouse', rules)).toBe('3 + 2 · 26');
    expect(boxHint('greenFlush', rules)).toBe('5 green · 36');
    expect(boxHint('fours', rules)).toBe('total of 4s');
    expect(boxHint('chance', rules)).toBe('total of all dice');
  });
});

describe('boxName', () => {
  it('names every box by its canonical name (D-001, D-005)', () => {
    expect(colorRules.boxes.map(boxName)).toEqual([
      'Aces', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes',
      'Three of a Kind', 'Four of a Kind', 'Full House', 'Small Straight', 'Large Straight', 'Yacht', 'Chance',
      'Red Flush', 'Green Flush', 'Blue Flush', 'Color Full House',
    ]);
  });
});

describe('opponentName', () => {
  it('names every opponent by their English name, in full and short (D-003, GAME-DESIGN §9)', () => {
    expect(OPPONENTS.map((id) => opponentName(id))).toEqual([
      'Timmy', 'Mrs. Pemberton', 'Lenny All-In', 'Iris', 'Old Frank', 'Margo', 'The Magister',
    ]);
    expect(OPPONENTS.map((id) => opponentName(id, 'short'))).toEqual(['Timmy', 'Mrs. P.', 'Lenny', 'Iris', 'Frank', 'Margo', 'Magister']);
  });
});

describe('modeName', () => {
  it('names the modes on screen (§7)', () => {
    expect([modeName('freeGame'), modeName('battle')]).toEqual(['Free game', 'Battle']);
  });
});
