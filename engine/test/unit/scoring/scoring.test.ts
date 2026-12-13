import { describe, expect, it } from 'vitest';
import { classicRules, colorRules, type RulesConfig } from '../../../src/rules/config';
import { bonusesFor, legalBoxes, maxScoreFor, scoreFor } from '../../../src/scoring/scoring';
import { card } from '../../support/card';
import { roll } from '../../support/dice';

const emptyClassic = () => card(classicRules);
const emptyColor = () => card(colorRules);

describe('R2 — what each box scores, Classic (§4.1, §4.2)', () => {
  it('upper boxes: the sum of the dice showing that face', () => {
    const r = roll('3 3 3 5 5');
    expect(scoreFor('threes', r, emptyClassic(), classicRules)).toBe(9);
    expect(scoreFor('fives', r, emptyClassic(), classicRules)).toBe(10);
    expect(scoreFor('aces', r, emptyClassic(), classicRules)).toBe(0);
  });

  it('Three of a Kind: the sum of all dice, or 0', () => {
    expect(scoreFor('threeOfAKind', roll('3 3 3 5 5'), emptyClassic(), classicRules)).toBe(19);
    expect(scoreFor('threeOfAKind', roll('3 3 5 5 6'), emptyClassic(), classicRules)).toBe(0);
  });

  it('Four of a Kind: the sum of all dice, or 0 — a Yacht counts', () => {
    expect(scoreFor('fourOfAKind', roll('4 4 4 4 6'), emptyClassic(), classicRules)).toBe(22);
    expect(scoreFor('fourOfAKind', roll('4 4 4 6 6'), emptyClassic(), classicRules)).toBe(0);
    expect(scoreFor('fourOfAKind', roll('2 2 2 2 2'), emptyClassic(), classicRules)).toBe(10);
  });

  it('Full House: 25, or 0 — a Yacht is not a Full House without the Joker', () => {
    expect(scoreFor('fullHouse', roll('3 3 3 5 5'), emptyClassic(), classicRules)).toBe(25);
    expect(scoreFor('fullHouse', roll('3 3 3 3 5'), emptyClassic(), classicRules)).toBe(0);
    expect(scoreFor('fullHouse', roll('5 5 5 5 5'), emptyClassic(), classicRules)).toBe(0);
  });

  it('Small Straight: 30 for four in a row, five included', () => {
    expect(scoreFor('smallStraight', roll('1 2 3 4 6'), emptyClassic(), classicRules)).toBe(30);
    expect(scoreFor('smallStraight', roll('1 2 3 4 5'), emptyClassic(), classicRules)).toBe(30);
    expect(scoreFor('smallStraight', roll('1 2 3 5 6'), emptyClassic(), classicRules)).toBe(0);
  });

  it('Large Straight: 40 for five in a row', () => {
    expect(scoreFor('largeStraight', roll('2 3 4 5 6'), emptyClassic(), classicRules)).toBe(40);
    expect(scoreFor('largeStraight', roll('1 2 3 4 6'), emptyClassic(), classicRules)).toBe(0);
  });

  it('Yacht: 50 for five of a kind', () => {
    expect(scoreFor('yacht', roll('6 6 6 6 6'), emptyClassic(), classicRules)).toBe(50);
    expect(scoreFor('yacht', roll('6 6 6 6 5'), emptyClassic(), classicRules)).toBe(0);
  });

  it('Chance: the sum of all dice', () => {
    expect(scoreFor('chance', roll('1 3 4 5 6'), emptyClassic(), classicRules)).toBe(19);
  });
});

describe('R2 — Color boxes (§5)', () => {
  it('Flush (c): 35 for five dice of colour c — its own colour only', () => {
    const r = roll('1r 3r 3r 5r 6r');
    expect(scoreFor('redFlush', r, emptyColor(), colorRules)).toBe(35);
    expect(scoreFor('greenFlush', r, emptyColor(), colorRules)).toBe(0);
    expect(scoreFor('blueFlush', roll('1b 3b 3b 5b 6g'), emptyColor(), colorRules)).toBe(0);
  });

  it.each([
    ['redFlush', '1r 3r 3r 5r 6r'],
    ['greenFlush', '1g 3g 3g 5g 6g'],
    ['blueFlush', '1b 3b 3b 5b 6b'],
  ] as const)('%s scores its own flush and nothing else', (box, own) => {
    for (const dice of ['1r 3r 3r 5r 6r', '1g 3g 3g 5g 6g', '1b 3b 3b 5b 6b', '1r 3g 3b 5r 6g']) {
      expect(scoreFor(box, roll(dice), emptyColor(), colorRules)).toBe(dice === own ? 35 : 0);
    }
  });

  it('Color Full House: 15 for three of one colour and two of another — a flush is not one', () => {
    expect(scoreFor('colorFullHouse', roll('1r 2r 3r 4g 6g'), emptyColor(), colorRules)).toBe(15);
    expect(scoreFor('colorFullHouse', roll('1r 2r 3r 4r 6r'), emptyColor(), colorRules)).toBe(0);
  });

  it('Classic boxes ignore colour', () => {
    expect(scoreFor('fullHouse', roll('3r 3g 3b 5r 5b'), emptyColor(), colorRules)).toBe(25);
    expect(scoreFor('fullHouse', roll('3r 3r 3r 5r 5r'), emptyColor(), colorRules)).toBe(25);
  });
});

describe('R3 — legal boxes and the free Joker (§4.4, §6.1, D-053)', () => {
  it('without a Yacht: every empty box of the mode', () => {
    const c = card(classicRules, { chance: 20, aces: 2 });
    expect(legalBoxes(roll('1 1 2 3 5'), c, classicRules)).toEqual(
      classicRules.boxes.filter((b) => b !== 'chance' && b !== 'aces'),
    );
  });

  it('a Yacht while the Yacht box is empty is no Joker: Full House scores 0, Sixes only its own sixes', () => {
    const c = emptyClassic();
    expect(legalBoxes(roll('4 4 4 4 4'), c, classicRules)).toEqual(classicRules.boxes);
    expect(scoreFor('fullHouse', roll('4 4 4 4 4'), c, classicRules)).toBe(0);
    expect(scoreFor('sixes', roll('4 4 4 4 4'), c, classicRules)).toBe(0);
  });

  it.each([50, 0])('Joker, Yacht = %i: every empty box is legal — none forced, none forbidden', (yacht) => {
    const c = card(classicRules, { yacht, chance: 22 });
    expect(legalBoxes(roll('4 4 4 4 4'), c, classicRules)).toEqual(classicRules.boxes.filter((b) => b !== 'yacht' && b !== 'chance'));
  });

  it('Joker: an upper box scores five of its own face — Fours 20, Sixes 30, Aces 5', () => {
    const c = card(classicRules, { yacht: 50 });
    const r = roll('4 4 4 4 4');
    expect(scoreFor('fours', r, c, classicRules)).toBe(20);
    expect(scoreFor('sixes', r, c, classicRules)).toBe(30);
    expect(scoreFor('aces', r, c, classicRules)).toBe(5);
    expect(scoreFor('twos', r, c, classicRules)).toBe(10);
  });

  it('Joker: the lower boxes at full value; Three/Four of a Kind and Chance the sum of the dice', () => {
    const c = card(classicRules, { yacht: 0, fours: 12 });
    const r = roll('4 4 4 4 4');
    expect(scoreFor('fullHouse', r, c, classicRules)).toBe(25);
    expect(scoreFor('smallStraight', r, c, classicRules)).toBe(30);
    expect(scoreFor('largeStraight', r, c, classicRules)).toBe(40);
    expect(scoreFor('threeOfAKind', r, c, classicRules)).toBe(20);
    expect(scoreFor('fourOfAKind', r, c, classicRules)).toBe(20);
    expect(scoreFor('chance', r, c, classicRules)).toBe(20);
  });

  it('Joker: the points are the config’s — a richer Full House, a richer joker', () => {
    const rich: RulesConfig = { ...classicRules, points: { ...classicRules.points, fullHouse: 40 } };
    expect(scoreFor('fullHouse', roll('2 2 2 2 2'), card(rich, { yacht: 50 }), rich)).toBe(40);
  });

  it('Joker in Color: any Flush 35, Color Full House 15, an upper box five of its face', () => {
    const c = card(colorRules, { yacht: 50 });
    const r = roll('4r 4g 4b 4r 4g');
    expect(legalBoxes(r, c, colorRules)).toEqual(colorRules.boxes.filter((b) => b !== 'yacht'));
    expect(scoreFor('redFlush', r, c, colorRules)).toBe(35);
    expect(scoreFor('blueFlush', r, c, colorRules)).toBe(35);
    expect(scoreFor('colorFullHouse', r, c, colorRules)).toBe(15);
    expect(scoreFor('sixes', r, c, colorRules)).toBe(30);
  });
});

describe('R4 — bonuses a commit earns (§4.3, §5.1, §6.3)', () => {
  it('no Yacht, no bonus', () => {
    const c = card(colorRules, { yacht: 50 });
    expect(bonusesFor('chance', roll('6r 6r 6r 6r 5r'), c, colorRules)).toEqual({ yacht: 0, colorYacht: 0 });
  });

  it('Yacht box holds 50: +1 Yacht bonus, wherever the roll is scored', () => {
    const c = card(classicRules, { yacht: 50 });
    expect(bonusesFor('chance', roll('3 3 3 3 3'), c, classicRules)).toEqual({ yacht: 1, colorYacht: 0 });
    expect(bonusesFor('threes', roll('3 3 3 3 3'), c, classicRules)).toEqual({ yacht: 1, colorYacht: 0 });
  });

  it('Yacht box holds 0: no bonus', () => {
    const c = card(colorRules, { yacht: 0 });
    expect(bonusesFor('chance', roll('3g 3g 3g 3g 3g'), c, colorRules)).toEqual({ yacht: 0, colorYacht: 0 });
  });

  it('the first Yacht, into the Yacht box: no Yacht bonus; a Color Yacht earns its bonus at once', () => {
    expect(bonusesFor('yacht', roll('3 3 3 3 3'), emptyColor(), colorRules)).toEqual({ yacht: 0, colorYacht: 0 });
    expect(bonusesFor('yacht', roll('3g 3g 3g 3g 3g'), emptyColor(), colorRules)).toEqual({ yacht: 0, colorYacht: 1 });
  });

  it('a Color Yacht elsewhere while the Yacht box is empty: no bonus', () => {
    expect(bonusesFor('chance', roll('3g 3g 3g 3g 3g'), emptyColor(), colorRules)).toEqual({ yacht: 0, colorYacht: 0 });
  });

  it('a repeat Color Yacht with Yacht = 50: both bonuses (+200)', () => {
    const c = card(colorRules, { yacht: 50 });
    expect(bonusesFor('greenFlush', roll('3g 3g 3g 3g 3g'), c, colorRules)).toEqual({ yacht: 1, colorYacht: 1 });
  });

  it('Classic has no Color Yacht bonus, even for five dice of one colour', () => {
    const c = card(classicRules, { yacht: 50 });
    expect(bonusesFor('chance', roll('3g 3g 3g 3g 3g'), c, classicRules)).toEqual({ yacht: 1, colorYacht: 0 });
  });
});

describe('R6 — point values come from the config (§6.2, §10.3)', () => {
  const rules: RulesConfig = {
    ...classicRules,
    points: { ...classicRules.points, fullHouse: 30, largeStraight: 45, yacht: 60 },
  };

  it('scores with the configured values', () => {
    expect(scoreFor('fullHouse', roll('3 3 3 5 5'), card(rules), rules)).toBe(30);
    expect(scoreFor('largeStraight', roll('1 2 3 4 5'), card(rules), rules)).toBe(45);
    expect(scoreFor('yacht', roll('1 1 1 1 1'), card(rules), rules)).toBe(60);
  });

  it('a Yacht box holding the configured Yacht value earns the bonus', () => {
    expect(bonusesFor('chance', roll('1 1 1 1 1'), card(rules, { yacht: 60 }), rules)).toEqual({
      yacht: 1,
      colorYacht: 0,
    });
  });
});

describe('the most a box can score (§8.7: a player’s maximum possible)', () => {
  it('upper: five of its face; Three/Four of a Kind and Chance: 30; the fixed boxes: their points', () => {
    expect(maxScoreFor('aces', colorRules)).toBe(5);
    expect(maxScoreFor('sixes', colorRules)).toBe(30);
    for (const box of ['threeOfAKind', 'fourOfAKind', 'chance'] as const) expect(maxScoreFor(box, colorRules)).toBe(30);
    expect(maxScoreFor('fullHouse', colorRules)).toBe(25);
    expect(maxScoreFor('smallStraight', colorRules)).toBe(30);
    expect(maxScoreFor('largeStraight', colorRules)).toBe(40);
    expect(maxScoreFor('yacht', colorRules)).toBe(50);
    expect(maxScoreFor('blueFlush', colorRules)).toBe(35);
    expect(maxScoreFor('colorFullHouse', colorRules)).toBe(15);
  });

  it('the fixed boxes’ points come from the rules config', () => {
    const rules: RulesConfig = { ...classicRules, points: { ...classicRules.points, fullHouse: 30 } };
    expect(maxScoreFor('fullHouse', rules)).toBe(30);
  });
});
