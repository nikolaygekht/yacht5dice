// Entity (thing): the five dice of a turn.
import { Die, type Roll } from './Die';

export type DieIndex = 0 | 1 | 2 | 3 | 4;
export const DIE_INDEXES: readonly DieIndex[] = [0, 1, 2, 3, 4];

export class DiceSet {
  readonly #dice: readonly [Die, Die, Die, Die, Die];

  constructor(roll: Roll) {
    const [a, b, c, d, e] = roll;
    this.#dice = [new Die(a), new Die(b), new Die(c), new Die(d), new Die(e)];
  }

  get(index: DieIndex): Die {
    return this.#dice[index];
  }

  /** The faces and colours as they are now. */
  get values(): Roll {
    const [a, b, c, d, e] = this.#dice;
    return [a.value, b.value, c.value, d.value, e.value];
  }

  get allHeld(): boolean {
    return this.#dice.every((die) => die.held);
  }

  lock(): void {
    for (const die of this.#dice) die.lock();
  }
}
