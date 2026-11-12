// Controller: rolls the dice of one turn (GAME-DESIGN §2). Roll 1 makes a new set of five dice;
// rolls 2 and 3 give a new face to every die not held; after the last roll the set is locked.
// Holding is not its business — that is the die's own state (`dice.get(i).hold()`).
import { DIE_INDEXES, DiceSet, type DieIndex } from './DiceSet';
import type { DiceSource, RollNumber } from './DiceSource';
import { RuleViolation } from '../rules/RuleViolation';

const ROLLS_PER_TURN = 3;

export class RollController {
  readonly #source: DiceSource;
  #dice: DiceSet | null = null;
  #rollsUsed: 0 | RollNumber = 0;

  constructor(source: DiceSource) {
    this.#source = source;
  }

  /** The turn's dice; none before the first roll. */
  get dice(): DiceSet | null {
    return this.#dice;
  }

  get rollsUsed(): 0 | RollNumber {
    return this.#rollsUsed;
  }

  get canRoll(): boolean {
    return this.#rollsUsed < ROLLS_PER_TURN && !(this.#dice?.allHeld ?? false);
  }

  roll(): void {
    if (this.#rollsUsed === ROLLS_PER_TURN) {
      throw new RuleViolation('rollLimit', 'a turn has at most three rolls');
    }
    if (this.#dice?.allHeld) {
      throw new RuleViolation('allHeld', 'all five dice are held: nothing to roll');
    }
    const roll: RollNumber = this.#rollsUsed === 0 ? 1 : this.#rollsUsed === 1 ? 2 : 3;
    const source = this.#source;
    if (this.#dice === null) {
      const at = (i: DieIndex) => source.dieFor(roll, i);
      this.#dice = new DiceSet([at(0), at(1), at(2), at(3), at(4)]);
    } else {
      for (const i of DIE_INDEXES) {
        const die = this.#dice.get(i);
        if (!die.held) die.land(source.dieFor(roll, i));
      }
    }
    this.#rollsUsed = roll;
    if (roll === ROLLS_PER_TURN) this.#dice.lock();
  }
}
