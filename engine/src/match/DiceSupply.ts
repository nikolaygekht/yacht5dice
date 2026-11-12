// Seam: where each seat's dice come from, turn by turn. Own dice for Free game and Battle, the
// scenario for Duplicate (GAME-DESIGN §7); a test can supply scripted dice.
import type { DiceSource } from '../dice/DiceSource';

export interface DiceSupply {
  /** The dice `seat`'s turn in round `round` (1 … N) rolls from. */
  sourceFor(seat: number, round: number): DiceSource;
}
