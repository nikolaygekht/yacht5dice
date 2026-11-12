// Controller: shows what the roll on the table would score — each legal box with its score, in
// scorecard order. The list the scorecard shows (P-3) and the bot will weigh. Changes nothing.
import type { Roll } from '../dice/Die';
import type { BoxId } from '../rules/boxes';
import type { RulesConfig } from '../rules/config';
import type { Scorecard } from '../result/Scorecard';
import { legalBoxes, scoreFor } from './scoring';

export interface ScoreOption {
  readonly box: BoxId;
  readonly score: number;
}

export class ScoringController {
  readonly #rules: RulesConfig;

  constructor(rules: RulesConfig) {
    this.#rules = rules;
  }

  options(roll: Roll, card: Scorecard): ScoreOption[] {
    return legalBoxes(roll, card, this.#rules).map((box) => ({
      box,
      score: scoreFor(box, roll, card, this.#rules),
    }));
  }
}
