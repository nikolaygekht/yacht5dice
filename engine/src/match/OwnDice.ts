// Entity (rule, implements DiceSupply): dice for Free game and Battle — each seat its own random
// stream, seeded from the match seed and the seat (GAME-DESIGN §7.1, §7.2). What one seat holds
// never changes another seat's dice.
import type { DiceSource } from '../dice/DiceSource';
import { RandomDiceSource } from '../random/RandomDiceSource';
import { createRng, deriveSeed, PURPOSE } from '../random/rng';
import type { DiceSupply } from './DiceSupply';

export class OwnDice implements DiceSupply {
  readonly #sources: readonly DiceSource[];

  constructor(seed: number, seats: number) {
    this.#sources = Array.from(
      { length: seats },
      (_, seat) => new RandomDiceSource(createRng(deriveSeed(seed, PURPOSE.dice, seat))),
    );
  }

  /** The seat's one stream, whatever the round: its dice run on from turn to turn. */
  sourceFor(seat: number): DiceSource {
    const source = this.#sources[seat];
    if (!source) throw new RangeError(`the match has no seat ${seat}`);
    return source;
  }
}
