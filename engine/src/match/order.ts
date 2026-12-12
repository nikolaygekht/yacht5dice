// Entity (rule): who moves first among the seats of a match, drawn from the match seed by a purpose
// of its own (GAME-DESIGN §7.1: two people face to face), so no other stream moves. The same seed
// gives the same seat in every JavaScript engine (§8.7).
import { PURPOSE, createRng, deriveSeed, uniformBelow } from '../random/rng';

/** The seat, 0 … seats − 1, that moves first in the match of `seed`. */
export function firstSeat(seed: number, seats: number): number {
  if (!Number.isInteger(seats) || seats < 1) throw new RangeError(`seats must be a positive integer, not ${seats}`);
  const rng = createRng(deriveSeed(seed, PURPOSE.order));
  return uniformBelow(seats, () => rng.nextUint32());
}
