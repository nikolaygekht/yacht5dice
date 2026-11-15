import { describe, expect, it } from 'vitest';
import { contributing } from '../../../src/bot/naiveHold';
import type { BoxId } from '../../../src/rules/boxes';
import { roll } from '../../support/dice';

/** The dice held, as their positions: '0 2 4'. */
const held = (box: BoxId, dice: string) =>
  [0, 1, 2, 3, 4].filter((i) => (contributing(box, roll(dice)) >> i) & 1).join(' ');

describe('B5 — the naive hold: the dice that contribute to the target (§8.5)', () => {
  it('Aces…Sixes: the dice of the target face', () => {
    expect(held('fours', '4 1 4 6 4')).toBe('0 2 4');
    expect(held('aces', '4 1 4 6 4')).toBe('1');
    expect(held('twos', '4 1 4 6 4')).toBe('');
  });

  it('Three / Four of a Kind, Yacht: the dice of the most frequent face — the higher on a tie', () => {
    expect(held('threeOfAKind', '2 5 5 3 5')).toBe('1 2 4');
    expect(held('fourOfAKind', '3 3 3 3 1')).toBe('0 1 2 3');
    expect(held('yacht', '6 6 1 6 2')).toBe('0 1 3');
    expect(held('threeOfAKind', '2 2 5 5 1')).toBe('2 3');
    // the higher of a tie wins wherever it stands, and a higher single die does not
    expect(held('threeOfAKind', '5 5 2 2 6')).toBe('0 1');
  });

  it('Full House: triple + pair; only a triple — the triple; only pairs — the pairs', () => {
    expect(held('fullHouse', '3 5 3 5 3')).toBe('0 1 2 3 4');
    expect(held('fullHouse', '4 4 1 4 6')).toBe('0 1 3');
    expect(held('fullHouse', '2 2 2 2 6')).toBe('0 1 2');
    expect(held('fullHouse', '1 6 1 6 3')).toBe('0 1 2 3');
    expect(held('fullHouse', '2 3 2 5 6')).toBe('0 2');
    expect(held('fullHouse', '1 2 3 4 6')).toBe('');
  });

  it('Small / Large Straight: one die per face of the longest run — the higher on a tie', () => {
    expect(held('smallStraight', '1 2 3 5 6')).toBe('0 1 2');
    expect(held('largeStraight', '6 5 3 2 4')).toBe('0 1 2 3 4');
    expect(held('largeStraight', '1 1 2 3 3')).toBe('0 2 3');
    expect(held('smallStraight', '1 2 4 5 1')).toBe('2 3');
  });

  it('Chance: the dice of 4 and up', () => {
    expect(held('chance', '1 4 6 2 5')).toBe('1 2 4');
  });

  it('Flush (c): the dice of colour c', () => {
    expect(held('redFlush', '1r 2g 3r 4b 5r')).toBe('0 2 4');
    expect(held('greenFlush', '1r 2g 3r 4b 5r')).toBe('1');
    expect(held('blueFlush', '1r 2g 3r 4b 5r')).toBe('3');
  });

  it('Color Full House: 3 + 2 by colour; only 3 — those; only pairs — the pairs', () => {
    expect(held('colorFullHouse', '1r 2r 3g 4r 5g')).toBe('0 1 2 3 4');
    expect(held('colorFullHouse', '1r 2r 3r 4g 5b')).toBe('0 1 2');
    expect(held('colorFullHouse', '1r 2r 3r 4r 5g')).toBe('0 1 2');
    expect(held('colorFullHouse', '1r 2g 3r 4g 5b')).toBe('0 1 2 3');
  });
});
