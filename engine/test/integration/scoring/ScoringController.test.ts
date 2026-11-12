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

  it('under the Joker, offers only what the Joker allows', () => {
    const scoring = new ScoringController(colorRules);
    const c = card(colorRules, { yacht: 50 });
    expect(scoring.options(roll('5 5 5 5 5'), c)).toEqual([{ box: 'fives', score: 25 }]);
  });

  it('changes nothing', () => {
    const scoring = new ScoringController(classicRules);
    const c = card(classicRules, { chance: 20 });
    scoring.options(roll('1 2 3 4 5'), c);
    expect(c.score('largeStraight')).toBe(null);
    expect(c.totals.grand).toBe(20);
  });
});
