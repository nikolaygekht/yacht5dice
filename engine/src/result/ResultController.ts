// Controller: commits a turn into one seat's card, the card it is given — checks that the chosen box is legal, takes
// its score and bonuses from the rules, and writes them (GAME-DESIGN §6.3). Every check comes
// before the first write, so a refused commit changes nothing.
import type { Roll } from '../dice/Die';
import type { BoxId } from '../rules/boxes';
import { RuleViolation } from '../rules/RuleViolation';
import { bonusesFor, legalBoxes, scoreFor } from '../scoring/scoring';
import type { Scorecard } from './Scorecard';

export class ResultController {
  readonly card: Scorecard;

  constructor(card: Scorecard) {
    this.card = card;
  }

  /** Writes `roll` into `box` and returns the score written there; the bonuses are the card's. */
  commit(box: BoxId, roll: Roll): number {
    const rules = this.card.rules;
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
    return score;
  }
}
