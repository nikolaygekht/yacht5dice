export { version } from './version';

// Rules
export {
  COLOR_BOXES,
  LOWER_BOXES,
  UPPER_BOXES,
  isUpperBox,
  upperBoxFor,
  type BoxId,
  type ColorBox,
  type LowerBox,
  type UpperBox,
} from './rules/boxes';
export { classicRules, colorRules, type RulesConfig } from './rules/config';
export { RuleViolation, type RuleCode } from './rules/RuleViolation';

// Chance
export { createRng, uniformBelow, type Rng } from './random/rng';
export { RandomDiceSource } from './random/RandomDiceSource';

// Dice and rolls
export { Die, type DieColor, type DieValue, type Face, type Roll } from './dice/Die';
export { DIE_INDEXES, DiceSet, type DieIndex } from './dice/DiceSet';
export type { DiceSource, RollNumber } from './dice/DiceSource';
export * from './dice/combinations';
export { RollController } from './dice/RollController';

// Scoring
export { bonusesFor, legalBoxes, scoreFor, type Bonuses } from './scoring/scoring';
export { ScoringController, type ScoreOption } from './scoring/ScoringController';

// Result
export { Scorecard, type Totals } from './result/Scorecard';
export { ResultController } from './result/ResultController';
