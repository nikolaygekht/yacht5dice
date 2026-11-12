// Entity (implements the DiceSource seam): dice for Free game and Battle. Each die is one uniform
// draw in 0…17 — face = draw mod 6 + 1, colour = ⌊draw / 6⌋ — so face and colour are independent
// and uniform (GAME-DESIGN §1). Dice are drawn in the order they are asked for.
import type { DiceSource } from '../dice/DiceSource';
import type { DieColor, DieValue, Face } from '../dice/Die';
import { uniformBelow, type Rng } from './rng';

const FACES: readonly Face[] = [1, 2, 3, 4, 5, 6];
const COLORS: readonly DieColor[] = [0, 1, 2];

export class RandomDiceSource implements DiceSource {
  readonly #rng: Rng;

  constructor(rng: Rng) {
    this.#rng = rng;
  }

  dieFor(): DieValue {
    const draw = uniformBelow(18, () => this.#rng.nextUint32());
    return { face: FACES[draw % 6], color: COLORS[(draw - (draw % 6)) / 6] };
  }
}
