// The Rules screen's numbers (D-052): every box has an example whose dice fit it — the engine scores
// it above 0, a flush's dice its own color — and its score is the engine's; the turns, the bonuses
// and the Joker's numbers are the rules config's, and other numbers in a config give other lines
// (layer 1).
import { describe, expect, it } from 'vitest';
import { Scorecard, classicRules, colorRules, scoreFor, type RulesConfig } from '@yacht/engine';
import { examples, jokerExample, rulesNumbers } from '../../../src/menu/rulesText';

describe('examples — five dice for each box', () => {
  it.each([
    ['classic', classicRules, 13],
    ['color', colorRules, 17],
  ] as const)('%s: one per box, in card order, each fitting its box and scored by the engine', (_, rules, count) => {
    const list = examples(rules);
    expect(list.map((e) => e.box)).toEqual(rules.boxes);
    expect(list).toHaveLength(count);
    for (const e of list) {
      expect(e.roll).toHaveLength(5);
      expect(e.score, e.box).toBe(scoreFor(e.box, e.roll, new Scorecard(rules), rules));
      expect(e.score, e.box).toBeGreaterThan(0);
    }
  });

  it('as the guide says: Full House 25, Small Straight 30, Yacht 50, Aces 3', () => {
    const score = Object.fromEntries(examples(classicRules).map((e) => [e.box, e.score]));
    expect(score).toMatchObject({ aces: 3, fullHouse: 25, smallStraight: 30, yacht: 50 });
  });

  it('a flush is shown in its own color; Color Full House three of one color, two of another', () => {
    const byBox = Object.fromEntries(examples(colorRules).map((e) => [e.box, e.roll]));
    expect(byBox.redFlush?.every((d) => d.color === 0)).toBe(true);
    expect(byBox.greenFlush?.every((d) => d.color === 1)).toBe(true);
    expect(byBox.blueFlush?.every((d) => d.color === 2)).toBe(true);
    const counts = [0, 1, 2].map((c) => byBox.colorFullHouse?.filter((d) => d.color === c).length ?? 0).sort();
    expect(counts).toEqual([0, 2, 3]);
  });

  it('other points in the config, other scores: never written beside the dice', () => {
    const rich: RulesConfig = { ...classicRules, points: { ...classicRules.points, fullHouse: 40 } };
    expect(examples(rich).find((e) => e.box === 'fullHouse')?.score).toBe(40);
  });
});

describe('rulesNumbers — the lines’ numbers from the config', () => {
  it('Classic: 13 turns, +35 at 63, the Yacht bonus +100 over 50, no Color Yacht bonus', () => {
    expect(rulesNumbers(classicRules)).toMatchObject({ turns: 13, upper: { threshold: 63, points: 35 }, yacht: 50, yachtBonus: 100, colorYachtBonus: null });
  });

  it('the free Joker’s example (D-053): five 4s in Sixes 30, Aces 5, Full House 25, Large Straight 40, Chance 20', () => {
    expect(jokerExample().map((d) => d.face)).toEqual([4, 4, 4, 4, 4]);
    expect(rulesNumbers(classicRules).joker).toEqual([
      { box: 'sixes', score: 30 },
      { box: 'aces', score: 5 },
      { box: 'fullHouse', score: 25 },
      { box: 'largeStraight', score: 40 },
      { box: 'chance', score: 20 },
    ]);
  });

  it('Color: 17 turns, the Color Yacht bonus, and the Joker in a Flush 35 and Color Full House 15', () => {
    const color = rulesNumbers(colorRules);
    expect(color).toMatchObject({ turns: 17, colorYachtBonus: 100 });
    expect(color.joker.slice(-2)).toEqual([
      { box: 'redFlush', score: 35 },
      { box: 'colorFullHouse', score: 15 },
    ]);
  });

  it('another config, other numbers', () => {
    const other: RulesConfig = { ...classicRules, upperBonus: { threshold: 70, points: 50 }, yachtBonus: 150 };
    expect(rulesNumbers(other)).toMatchObject({ upper: { threshold: 70, points: 50 }, yachtBonus: 150 });
  });
});
