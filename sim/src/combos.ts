// Entity (rule): GAME-DESIGN §12's measure — the chance to make a box in one turn (three rolls),
// playing only for it with the naive hold (§8.5: keep the dice that already contribute). Used for the
// boxes §12 left unmeasured: a Flush of one colour and Color Full House.
import {
  contributing,
  createRng,
  RandomDiceSource,
  Scorecard,
  scoreFor,
  type BoxId,
  type DieValue,
  type Roll,
  type RulesConfig,
} from '@yacht/engine';

export interface Chance {
  readonly turns: number;
  /** The share of turns that made the box. */
  readonly share: number;
  /** 1.96 × √(share × (1 − share) / turns). */
  readonly halfWidth: number;
}

export function makeChance(rules: RulesConfig, box: BoxId, turns: number, seed: number): Chance {
  const source = new RandomDiceSource(createRng(seed));
  const empty = new Scorecard(rules);
  let made = 0;
  for (let t = 0; t < turns; t++) {
    let dice: DieValue[] = [0, 1, 2, 3, 4].map(() => source.dieFor());
    for (let roll = 2; roll <= 3; roll++) {
      const keep = contributing(box, dice as unknown as Roll);
      if (keep === 0b11111) break;
      dice = dice.map((d, i) => ((keep >> i) & 1 ? d : source.dieFor()));
    }
    if (scoreFor(box, dice as unknown as Roll, empty, rules) > 0) made++;
  }
  const share = made / turns;
  return { turns, share, halfWidth: 1.96 * Math.sqrt((share * (1 - share)) / turns) };
}
