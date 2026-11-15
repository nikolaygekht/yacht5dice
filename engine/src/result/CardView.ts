// Entity (seam): a card that can be read but not written. The scoring rules and the bot see a card
// through it — the bot cannot write into one (GAME-DESIGN §8.1).
import type { BoxId } from '../rules/boxes';
import type { RulesConfig } from '../rules/config';
import type { Totals } from './Scorecard';

export interface CardView {
  readonly rules: RulesConfig;
  /** The score written in `box`, or null while it is empty (or not in this mode). */
  score(box: BoxId): number | null;
  readonly yachtBonuses: number;
  readonly colorYachtBonuses: number;
  /** How many boxes are written. */
  readonly filled: number;
  readonly isComplete: boolean;
  readonly totals: Totals;
}
