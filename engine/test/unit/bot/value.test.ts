import { describe, expect, it } from 'vitest';
import type { ProfileParams } from '../../../src/bot/profile';
import type { BotTables } from '../../../src/bot/tables';
import { boxValue, openUpper, type ValueContext } from '../../../src/bot/value';
import type { CardView } from '../../../src/result/CardView';
import type { BoxId } from '../../../src/rules/boxes';
import { classicRules, colorRules } from '../../../src/rules/config';
import { card } from '../../support/card';
import { roll } from '../../support/dice';

/** Every weight 1: V is the score, plus the bonus effect and extra, minus the reserve. */
const plain: ProfileParams = {
  horizon: 2,
  reserveW: 1,
  bonusW: 1,
  risk: 0,
  boxW: {},
  colorAwareness: 1,
  impatience: 0,
  stopValue: null,
  tieBreak: 'lowestReserve',
  tableAwareness: 0,
  riskMax: 0.5,
  temperature: 0,
  cutoffK: 3,
  endgameT: 0.3,
  mood: { risk: 0, boxW: 0, bonusW: 0 },
  quirks: [],
};

/**
 * Tables made for working by hand. Reserve: a few round numbers, 0 on the last turn. The upper
 * bonus: certain at 63, a coin flip while Sixes is open, otherwise lost.
 */
const RESERVE: Partial<Record<BoxId, number>> = { fullHouse: 8, chance: 20, sixes: 12, yacht: 10, redFlush: 10 };
const tables: BotTables = {
  reserve: (box, turnsLeft) => (turnsLeft === 1 ? 0 : (RESERVE[box] ?? 0)),
  pBonus: (open, total) => (total >= 63 ? 1 : open & (1 << 5) ? 0.5 : 0),
};

const ctx = (c: CardView, params: Partial<ProfileParams> = {}, turnsLeft = 10): ValueContext => ({
  card: c,
  turnsLeft,
  params: { ...plain, ...params },
  tables,
});

describe('openUpper — the open upper boxes as bits', () => {
  it('bit f − 1 for each empty upper box', () => {
    expect(openUpper(card(classicRules))).toBe(0b111111);
    expect(openUpper(card(classicRules, { aces: 3, sixes: 18, chance: 20 }))).toBe(0b011110);
  });
});

describe('B1 — V(b, d) per §8.3', () => {
  const empty = card(classicRules);

  it('a lower box: the score minus the reserve', () => {
    // 25 − 8
    expect(boxValue('fullHouse', roll('3 3 3 5 5'), ctx(empty))).toBe(17);
  });

  it('the style weight multiplies the score, not the reserve', () => {
    // 1.2 × 25 − 8
    expect(boxValue('fullHouse', roll('3 3 3 5 5'), ctx(empty, { boxW: { fullHouse: 1.2 } }))).toBeCloseTo(22, 12);
  });

  it('reserveW scales the reserve', () => {
    // 25 − 0.5 × 8
    expect(boxValue('fullHouse', roll('3 3 3 5 5'), ctx(empty, { reserveW: 0.5 }))).toBe(21);
  });

  it('no reserve on the last turn: a zero costs nothing more than itself', () => {
    expect(boxValue('yacht', roll('1 2 3 4 6'), ctx(empty))).toBe(-10);
    expect(boxValue('yacht', roll('1 2 3 4 6'), ctx(empty, {}, 1))).toBe(0);
  });

  it('an upper box that makes the bonus certain: + bonusW × 35 × the rise', () => {
    // upper 40 so far, Sixes open (P = 0.5). Four sixes: 24 → 64 ≥ 63, P = 1.
    // 24 + 35 × 0.5 − 12 = 29.5
    const c = card(classicRules, { aces: 3, twos: 6, threes: 9, fours: 12, fives: 10 });
    expect(boxValue('sixes', roll('6 6 6 6 2'), ctx(c))).toBe(29.5);
    // bonusW 0: 24 − 12
    expect(boxValue('sixes', roll('6 6 6 6 2'), ctx(c, { bonusW: 0 }))).toBe(12);
  });

  it('an upper box that loses the bonus: the fall counts against it', () => {
    // the same card; a zero in Sixes closes it at 40: P 0.5 → 0. 0 − 17.5 − 12
    const c = card(classicRules, { aces: 3, twos: 6, threes: 9, fours: 12, fives: 10 });
    expect(boxValue('sixes', roll('1 2 3 4 5'), ctx(c))).toBe(-29.5);
  });

  it('the bonus points come from the rules config', () => {
    const rules = { ...classicRules, upperBonus: { threshold: 63, points: 50 } };
    const c = card(rules, { aces: 3, twos: 6, threes: 9, fours: 12, fives: 10 });
    // 24 + 50 × 0.5 − 12
    expect(boxValue('sixes', roll('6 6 6 6 2'), ctx(c))).toBe(37);
  });

  it('a lower box leaves the bonus alone', () => {
    const c = card(classicRules, { aces: 3, twos: 6, threes: 9, fours: 12, fives: 10 });
    // 24 + 2 = 26 − 20
    expect(boxValue('chance', roll('6 6 6 6 2'), ctx(c))).toBe(6);
  });

  it('extra: a second Yacht earns its bonus, unweighted (§4.3)', () => {
    // Yacht = 50, Fours filled: the Joker lets 4 4 4 4 4 into Chance. 20 + 100 − 20
    const c = card(classicRules, { yacht: 50, fours: 12 });
    expect(boxValue('chance', roll('4 4 4 4 4'), ctx(c))).toBe(100);
    // and into Full House at full value (§4.4): 25 + 100 − 8
    expect(boxValue('fullHouse', roll('4 4 4 4 4'), ctx(c))).toBe(117);
  });

  it('extra: a repeat Color Yacht earns both bonuses; colorAwareness weighs the box, not the bonus (§5.1)', () => {
    const c = card(colorRules, { yacht: 50, fours: 12 });
    // Green Flush 35 + 100 + 100
    expect(boxValue('greenFlush', roll('4g 4g 4g 4g 4g'), ctx(c))).toBe(235);
    // 0.5 × 35 + 200
    expect(boxValue('greenFlush', roll('4g 4g 4g 4g 4g'), ctx(c, { colorAwareness: 0.5 }))).toBe(217.5);
  });

  it('colorAwareness weighs a colour box’s reserve too', () => {
    // 0.5 × 35 − 0.5 × 10
    const c = card(colorRules);
    expect(boxValue('redFlush', roll('1r 2r 3r 4r 6r'), ctx(c, { colorAwareness: 0.5 }))).toBe(12.5);
    // and leaves the other boxes alone: 25 − 8
    expect(boxValue('fullHouse', roll('3r 3g 3b 5r 5g'), ctx(c, { colorAwareness: 0.5 }))).toBe(17);
  });
});
