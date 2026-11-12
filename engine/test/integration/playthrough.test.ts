import { describe, expect, it } from 'vitest';
import type { DieIndex } from '../../src/dice/DiceSet';
import { RollController } from '../../src/dice/RollController';
import { RandomDiceSource } from '../../src/random/RandomDiceSource';
import { createRng, uniformBelow } from '../../src/random/rng';
import { ResultController } from '../../src/result/ResultController';
import type { BoxId } from '../../src/rules/boxes';
import { classicRules, colorRules, type RulesConfig } from '../../src/rules/config';
import { ScoringController } from '../../src/scoring/ScoringController';
import { scriptedSource } from '../support/dice';

interface Turn {
  /** All the dice the turn's rolls bring, in order: five, then one per die not held. */
  readonly dice: string;
  /** Dice to hold after roll 1, after roll 2. */
  readonly holds?: readonly (readonly DieIndex[])[];
  readonly box: BoxId;
}

/** Plays a match through the three controllers alone and returns the final card. */
function play(rules: RulesConfig, turns: readonly Turn[]) {
  const scoring = new ScoringController(rules);
  const result = new ResultController(rules);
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

const upperTurns: Turn[] = [
  { dice: '1 1 1 2 3', box: 'aces' }, //   3
  { dice: '2 2 2 5 6', box: 'twos' }, //   6
  { dice: '3 3 3 3 1', box: 'threes' }, // 12
  { dice: '4 4 4 1 2', box: 'fours' }, //  12
  { dice: '5 5 5 2 3', box: 'fives' }, //  15
  { dice: '6 6 6 1 2', box: 'sixes' }, //  18 → upper 66 ≥ 63: +35 (§4.1)
];

describe('C1 — whole matches through the controllers', () => {
  it('Classic: 13 turns, grand total 414', () => {
    const c = play(classicRules, [
      ...upperTurns,
      // 6 6 6 2 3, hold three sixes → 6 1, hold the six → 6: a Yacht in three rolls. 50
      { dice: '6 6 6 2 3  6 1  6', holds: [[0, 1, 2], [3]], box: 'yacht' },
      // A second Yacht, Yacht = 50: +100 (§4.3). Twos is filled, so the Joker allows any empty
      // lower box at full value (§4.4): Large Straight. 40
      { dice: '2 2 2 2 2', box: 'largeStraight' },
      { dice: '1 2 3 4 6', box: 'smallStraight' }, // 30
      { dice: '2 2 3 3 3', box: 'fullHouse' }, //     25
      { dice: '4 4 4 4 6', box: 'fourOfAKind' }, //   22
      { dice: '5 5 5 6 6', box: 'threeOfAKind' }, //  27
      { dice: '1 3 4 5 6', box: 'chance' }, //        19
    ]);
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
    const c = play(colorRules, [
      ...upperTurns,
      // A red Color Yacht into the Yacht box: 50, and the Color Yacht bonus +100 (§5.1)
      { dice: '6r 6r 6r 6r 6r', box: 'yacht' },
      // A blue Color Yacht, Yacht = 50: +100 and +100. Joker: Twos filled → Blue Flush. 35
      { dice: '2b 2b 2b 2b 2b', box: 'blueFlush' },
      { dice: '1r 2r 3r 4r 6r', box: 'redFlush' }, //        35
      { dice: '2 3 4 5 6', box: 'largeStraight' }, //        40
      { dice: '1 2 3 4 6', box: 'smallStraight' }, //        30
      { dice: '2 2 3 3 3', box: 'fullHouse' }, //            25
      { dice: '4 4 4 4 6', box: 'fourOfAKind' }, //          22
      { dice: '5 5 5 6 6', box: 'threeOfAKind' }, //         27
      { dice: '1 3 4 5 6', box: 'chance' }, //               19
      { dice: '1g 1g 2g 5g 6g', box: 'greenFlush' }, //      35
      { dice: '1r 2r 3r 4g 6g', box: 'colorFullHouse' }, //  15
    ]);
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

describe('every legal path stays legal: random play', () => {
  // Random dice and random legal choices, from fixed seeds. No path may reach a RuleViolation, and
  // every finished card must keep the invariants of §4.5 and §5.2.
  const MATCHES = 10_000;

  function randomMatch(rules: RulesConfig, seed: number) {
    const dice = new RandomDiceSource(createRng(seed));
    const choices = createRng((seed + 0x5bd1e995) >>> 0);
    const pick = (n: number) => uniformBelow(n, () => choices.nextUint32());
    const scoring = new ScoringController(rules);
    const result = new ResultController(rules);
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
