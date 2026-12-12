import { describe, expect, it } from 'vitest';
import { ResultController } from '../../../src/result/ResultController';
import { Scorecard } from '../../../src/result/Scorecard';
import { classicRules, colorRules } from '../../../src/rules/config';
import { roll } from '../../support/dice';
import { violation } from '../../support/violation';

describe('ResultController — committing a turn', () => {
  it('writes into the card it is given, by that card’s rules', () => {
    const card = new Scorecard(colorRules);
    new ResultController(card).commit('redFlush', roll('1r 2r 3r 4r 6r'));
    expect(card.score('redFlush')).toBe(35);
  });

  it('writes the score into the chosen box', () => {
    const result = new ResultController(new Scorecard(classicRules));
    result.commit('fullHouse', roll('3 3 3 5 5'));
    expect(result.card.score('fullHouse')).toBe(25);
    expect(result.card.totals.grand).toBe(25);
  });

  it('writes 0 when the dice do not meet the box (§2.1)', () => {
    const result = new ResultController(new Scorecard(classicRules));
    expect(result.commit('largeStraight', roll('3 3 3 5 5'))).toBe(0);
    expect(result.card.score('largeStraight')).toBe(0);
  });

  it('returns the score it wrote in the box (step 019)', () => {
    expect(new ResultController(new Scorecard(classicRules)).commit('fullHouse', roll('3 3 3 5 5'))).toBe(25);
  });

  it('a Color Yacht into the Yacht box: 50 and the Color Yacht bonus (§5.1)', () => {
    const result = new ResultController(new Scorecard(colorRules));
    result.commit('yacht', roll('6b 6b 6b 6b 6b'));
    expect(result.card.score('yacht')).toBe(50);
    expect(result.card.yachtBonuses).toBe(0);
    expect(result.card.colorYachtBonuses).toBe(1);
  });

  it('a repeat Color Yacht with Yacht = 50, scored by the Joker: +200 on top of the box (§5.1)', () => {
    const result = new ResultController(new Scorecard(colorRules));
    result.commit('yacht', roll('6 6 6 6 6'));
    result.commit('twos', roll('2 2 1 3 4'));
    result.commit('greenFlush', roll('2g 2g 2g 2g 2g'));
    // yacht 50 + twos 4 + green flush 35 + Yacht bonus 100 + Color Yacht bonus 100
    expect(result.card.totals.grand).toBe(289);
  });
});

describe('C2 — an illegal commit is refused and changes nothing (§6.1)', () => {
  it('a box already written', () => {
    const result = new ResultController(new Scorecard(classicRules));
    result.commit('chance', roll('6 6 5 5 4'));
    expect(violation(() => result.commit('chance', roll('1 1 1 1 2')))).toBe('boxFilled');
    expect(result.card.score('chance')).toBe(26);
  });

  it('a box outside the Joker: the matching upper box is forced', () => {
    const result = new ResultController(new Scorecard(classicRules));
    result.commit('yacht', roll('3 3 3 3 3'));
    expect(violation(() => result.commit('chance', roll('4 4 4 4 4')))).toBe('boxNotLegal');
    expect(result.card.score('chance')).toBe(null);
    expect(result.card.yachtBonuses).toBe(0);
    expect(result.card.totals.grand).toBe(50);
  });

  it('a box outside the Joker: with Yacht = 0, an upper box while a lower one is empty', () => {
    const result = new ResultController(new Scorecard(classicRules));
    result.commit('yacht', roll('1 2 3 4 6'));
    result.commit('fours', roll('4 4 4 1 2'));
    expect(violation(() => result.commit('aces', roll('4 4 4 4 4')))).toBe('boxNotLegal');
    expect(result.card.score('aces')).toBe(null);
  });

  it('a box this mode does not have', () => {
    const result = new ResultController(new Scorecard(classicRules));
    expect(violation(() => result.commit('redFlush', roll('1r 2r 3r 4r 6r')))).toBe('boxNotInMode');
    expect(result.card.totals.grand).toBe(0);
  });
});
