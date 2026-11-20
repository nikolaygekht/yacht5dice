import { describe, expect, it } from 'vitest';
import { Scorecard } from '../../../src/result/Scorecard';
import { classicRules, colorRules } from '../../../src/rules/config';
import { card } from '../../support/card';
import { violation } from '../../support/violation';

describe('Scorecard', () => {
  it('starts with every box of its mode empty', () => {
    const c = new Scorecard(colorRules);
    expect(colorRules.boxes.every((box) => c.score(box) === null)).toBe(true);
    expect(c.isComplete).toBe(false);
    expect(c.totals.grand).toBe(0);
  });

  it('keeps what is written', () => {
    const c = card(classicRules, { fullHouse: 25, aces: 0 });
    expect(c.score('fullHouse')).toBe(25);
    expect(c.score('aces')).toBe(0);
    expect(c.score('twos')).toBe(null);
  });

  it('a box is written once (§2.2)', () => {
    const c = card(classicRules, { chance: 22 });
    expect(violation(() => c.write('chance', 30))).toBe('boxFilled');
    expect(c.score('chance')).toBe(22);
  });

  it('has only the boxes and bonuses of its mode', () => {
    const c = new Scorecard(classicRules);
    expect(violation(() => c.write('redFlush', 35))).toBe('boxNotInMode');
    expect(violation(() => c.addColorYachtBonus())).toBe('boxNotInMode');
    expect(c.colorYachtBonuses).toBe(0);
  });

  it('counts the boxes written — zeros too, a refused write not', () => {
    const c = card(classicRules, { chance: 22, aces: 0 });
    expect(c.filled).toBe(2);
    violation(() => c.write('chance', 30));
    expect(c.filled).toBe(2);
    expect(new Scorecard(colorRules).filled).toBe(0);
  });

  it('is complete when every box is written', () => {
    const c = new Scorecard(classicRules);
    for (const box of classicRules.boxes) c.write(box, 0);
    expect(c.isComplete).toBe(true);
  });
});

describe('totals (§4.5, §5.2)', () => {
  it('upper bonus +35 at 63 (§4.1)', () => {
    const c = card(classicRules, { aces: 3, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 18 });
    expect(c.totals).toMatchObject({ upper: 63, upperBonus: 35, upperTotal: 98 });
  });

  it('no upper bonus at 62', () => {
    const c = card(classicRules, { aces: 2, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 18 });
    expect(c.totals).toMatchObject({ upper: 62, upperBonus: 0, upperTotal: 62 });
  });

  it('lower total adds 100 per Yacht bonus and per Color Yacht bonus', () => {
    const c = card(colorRules, { yacht: 50, chance: 20, redFlush: 35 });
    c.addYachtBonus();
    c.addYachtBonus();
    c.addColorYachtBonus();
    expect(c.yachtBonuses).toBe(2);
    expect(c.colorYachtBonuses).toBe(1);
    expect(c.totals).toEqual({
      upper: 0,
      upperBonus: 0,
      upperTotal: 0,
      lower: 105,
      yachtBonus: 200,
      colorYachtBonus: 100,
      lowerTotal: 405,
      grand: 405,
    });
  });

  it('grand total is upper total plus lower total', () => {
    const c = card(classicRules, { sixes: 24, chance: 23, fullHouse: 25 });
    expect(c.totals).toMatchObject({ upperTotal: 24, lowerTotal: 48, grand: 72 });
  });

  // The best possible score in every box, worked out from §4–5.
  const perfectClassic = {
    aces: 5, twos: 10, threes: 15, fours: 20, fives: 25, sixes: 30,
    threeOfAKind: 30, fourOfAKind: 30, fullHouse: 25, smallStraight: 30, largeStraight: 40,
    yacht: 50, chance: 30,
  };

  it('a perfect Classic card without Yacht bonuses is 375 (§4.5)', () => {
    expect(card(classicRules, perfectClassic).totals.grand).toBe(375);
  });

  it('a perfect Color card without bonuses is 495 (§5.2)', () => {
    const c = card(colorRules, {
      ...perfectClassic, redFlush: 35, greenFlush: 35, blueFlush: 35, colorFullHouse: 15,
    });
    expect(c.totals.grand).toBe(495);
  });
});

describe('Scorecard — a copy (§8.7: the cards as they stood at the start of a round)', () => {
  it('has the same scores and bonuses, and stays as it was when the card goes on', () => {
    const c = new Scorecard(colorRules);
    c.write('yacht', 50);
    c.addYachtBonus();
    c.addColorYachtBonus();
    c.write('sixes', 24);
    const before = c.copy();
    c.write('chance', 22);
    c.addYachtBonus();
    expect(before.score('sixes')).toBe(24);
    expect(before.score('chance')).toBe(null);
    expect(before.filled).toBe(2);
    expect(before.yachtBonuses).toBe(1);
    expect(before.colorYachtBonuses).toBe(1);
    expect(before.totals.grand).toBe(50 + 24 + 100 + 100);
    expect(before.rules).toBe(colorRules);
    // and writing the copy leaves the card alone
    before.write('aces', 3);
    expect(c.score('aces')).toBe(null);
  });
});
