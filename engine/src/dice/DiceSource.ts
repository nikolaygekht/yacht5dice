// Seam: where a new face comes from. Free game and Battle use RandomDiceSource; Duplicate's
// scenario (GAME-DESIGN §7.3) is the die at turn t, roll k, position i, and plugs in here.
import type { DieValue } from './Die';
import type { DieIndex } from './DiceSet';

export type RollNumber = 1 | 2 | 3;

export interface DiceSource {
  /** The face and colour for the die at `index` on roll `roll` of this turn. */
  dieFor(roll: RollNumber, index: DieIndex): DieValue;
}
