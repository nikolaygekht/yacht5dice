import { describe, expect, it } from 'vitest';
import { classicRules, colorRules } from '../../../src/rules/config';
import { ScoringController } from '../../../src/scoring/ScoringController';
import { card } from '../../support/card';
import { roll } from '../../support/dice';

describe('ScoringController — what the roll would score', () => {
  it('lists every legal box with its score, in scorecard order', () => {
    const scoring = new ScoringController(classicRules);
    const options = scoring.options(roll('3 3 3 5 5'), card(classicRules, { fullHouse: 25 }));
    expect(options).toEqual([
      { box: 'aces', score: 0 },
      { box: 'twos', score: 0 },
      { box: 'threes', score: 9 },
      { box: 'fours', score: 0 },
      { box: 'fives', score: 10 },
      { box: 'sixes', score: 0 },
      { box: 'threeOfAKind', score: 19 },
      { box: 'fourOfAKind', score: 0 },
      { box: 'smallStraight', score: 0 },
      { box: 'largeStraight', score: 0 },
      { box: 'yacht', score: 0 },
      { box: 'chance', score: 19 },
    ]);
  });

  it('under the free Joker, offers every empty box at full value (D-053)', () => {
    const scoring = new ScoringController(colorRules);
    const c = card(colorRules, { yacht: 50 });
    const options = scoring.options(roll('5r 5g 5b 5r 5g'), c);
    expect(options.map((o) => o.box)).toEqual(colorRules.boxes.filter((b) => b !== 'yacht'));
    expect(options).toContainEqual({ box: 'sixes', score: 30 });
    expect(options).toContainEqual({ box: 'aces', score: 5 });
    expect(options).toContainEqual({ box: 'largeStraight', score: 40 });
    expect(options).toContainEqual({ box: 'blueFlush', score: 35 });
  });

  it('changes nothing', () => {
    const scoring = new ScoringController(classicRules);
    const c = card(classicRules, { chance: 20 });
    scoring.options(roll('1 2 3 4 5'), c);
    expect(c.score('largeStraight')).toBeNull();
    expect(c.totals.grand).toBe(20);
  });
});
