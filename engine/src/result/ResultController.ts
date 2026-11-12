// Controller: commits a turn into one player's card — checks that the chosen box is legal, takes
// its score and bonuses from the rules, and writes them (GAME-DESIGN §6.3). Every check comes
// before the first write, so a refused commit changes nothing.
import type { Roll } from '../dice/Die';
import type { BoxId } from '../rules/boxes';
import type { RulesConfig } from '../rules/config';
import { RuleViolation } from '../rules/RuleViolation';
import { bonusesFor, legalBoxes, scoreFor } from '../scoring/scoring';
import { Scorecard } from './Scorecard';

export class ResultController {
  readonly card: Scorecard;
  readonly #rules: RulesConfig;

  constructor(rules: RulesConfig) {
    this.#rules = rules;
    this.card = new Scorecard(rules);
  }

  commit(box: BoxId, roll: Roll): void {
    const rules = this.#rules;
    if (!legalBoxes(roll, this.card, rules).includes(box)) {
      if (!rules.boxes.includes(box)) {
        throw new RuleViolation('boxNotInMode', `this mode has no box "${box}"`);
      }
      if (this.card.score(box) !== null) {
        throw new RuleViolation('boxFilled', `"${box}" is already written`);
      }
      throw new RuleViolation('boxNotLegal', `the Joker does not allow "${box}" (§4.4)`);
    }
    const score = scoreFor(box, roll, this.card, rules);
    const bonuses = bonusesFor(box, roll, this.card, rules);
    this.card.write(box, score);
    if (bonuses.yacht) this.card.addYachtBonus();
    if (bonuses.colorYacht) this.card.addColorYachtBonus();
  }
}
