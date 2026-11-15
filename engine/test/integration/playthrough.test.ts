import { describe, expect, it } from 'vitest';
import { RollController } from '../../src/dice/RollController';
import { ResultController } from '../../src/result/ResultController';
import { Scorecard } from '../../src/result/Scorecard';
import { classicRules, colorRules, type RulesConfig } from '../../src/rules/config';
import { ScoringController } from '../../src/scoring/ScoringController';
import { scriptedSource } from '../support/dice';
import { CLASSIC_414, COLOR_734, type Turn } from '../support/turns';

/** Plays a match through the three controllers alone and returns the final card. */
function play(rules: RulesConfig, turns: readonly Turn[]) {
  const scoring = new ScoringController(rules);
  const result = new ResultController(new Scorecard(rules));
  for (const turn of turns) {
    const rolls = new RollController(scriptedSource(turn.dice));
    rolls.roll();
    for (const hold of turn.holds ?? []) {
      for (const i of hold) rolls.dice?.get(i).hold();
      rolls.roll();
    }
    const dice = rolls.dice;
    if (!dice) throw new Error('no dice');
    expect(scoring.options(dice.values, result.card).map((o) => o.box)).toContain(turn.box);
    result.commit(turn.box, dice.values);
  }
  return result.card;
}

describe('C1 — whole matches through the controllers', () => {
  it('Classic: 13 turns, grand total 414', () => {
    const c = play(classicRules, CLASSIC_414);
    expect(c.isComplete).toBe(true);
    // upper 66 + 35 = 101; lower 50+40+30+25+22+27+19 = 213, + 100 = 313; grand 414
    expect(c.totals).toEqual({
      upper: 66,
      upperBonus: 35,
      upperTotal: 101,
      lower: 213,
      yachtBonus: 100,
      colorYachtBonus: 0,
      lowerTotal: 313,
      grand: 414,
    });
  });

  it('Color: 17 turns, grand total 734', () => {
    const c = play(colorRules, COLOR_734);
    expect(c.isComplete).toBe(true);
    // upper 101; lower boxes 333, + Yacht bonus 100 + Color Yacht bonuses 200 = 633; grand 734
    expect(c.totals).toEqual({
      upper: 66,
      upperBonus: 35,
      upperTotal: 101,
      lower: 333,
      yachtBonus: 100,
      colorYachtBonus: 200,
      lowerTotal: 633,
      grand: 734,
    });
  });
});
