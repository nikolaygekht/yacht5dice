// Random play in volume — 10,000 matches per mode; left out of mutation runs
// (`vitest.mutation.config.ts`, DECISIONS.md D-013): it proves that no legal path breaks a rule.
import { describe, expect, it } from 'vitest';
import { RollController } from '../../src/dice/RollController';
import { RandomDiceSource } from '../../src/random/RandomDiceSource';
import { createRng, uniformBelow } from '../../src/random/rng';
import { ResultController } from '../../src/result/ResultController';
import { Scorecard } from '../../src/result/Scorecard';
import { classicRules, colorRules, type RulesConfig } from '../../src/rules/config';
import { ScoringController } from '../../src/scoring/ScoringController';

describe('every legal path stays legal: random play', () => {
  // Random dice and random legal choices, from fixed seeds. No path may reach a RuleViolation, and
  // every finished card must keep the invariants of §4.5 and §5.2.
  const MATCHES = 10_000;

  function randomMatch(rules: RulesConfig, seed: number) {
    const dice = new RandomDiceSource(createRng(seed));
    const choices = createRng((seed + 0x5bd1e995) >>> 0);
    const pick = (n: number) => uniformBelow(n, () => choices.nextUint32());
    const scoring = new ScoringController(rules);
    const result = new ResultController(new Scorecard(rules));
    for (let t = 0; t < rules.boxes.length; t++) {
      const turn = new RollController(dice);
      turn.roll();
      while (turn.canRoll && pick(2) === 1) {
        for (const i of [0, 1, 2, 3, 4] as const) {
          if (pick(2) === 1) turn.dice?.get(i).hold();
          else turn.dice?.get(i).release();
        }
        if (turn.canRoll) turn.roll();
      }
      const values = turn.dice?.values;
      if (!values) throw new Error('no dice');
      const options = scoring.options(values, result.card);
      const choice = options[pick(options.length)];
      if (!choice) throw new Error('no legal box while the card has empty ones');
      result.commit(choice.box, values);
    }
    return result.card;
  }

  it.each([
    ['Classic', classicRules, 235],
    ['Color', colorRules, 355],
  ] as const)('%s: random matches end complete and consistent', (_name, rules, maxLower) => {
    for (let seed = 0; seed < MATCHES; seed++) {
      const c = randomMatch(rules, seed);
      const t = c.totals;
      expect(c.isComplete).toBe(true);
      expect(t.upper).toBeLessThanOrEqual(105);
      expect(t.lower).toBeLessThanOrEqual(maxLower);
      expect(t.upperBonus === 35).toBe(t.upper >= 63);
      expect(t.upperTotal).toBe(t.upper + t.upperBonus);
      expect(t.lowerTotal).toBe(t.lower + t.yachtBonus + t.colorYachtBonus);
      expect(t.grand).toBe(t.upperTotal + t.lowerTotal);
    }
  });
});
