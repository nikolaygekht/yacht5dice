// Entity (rule): what makes a mode (GAME-DESIGN §7) — which line-ups it allows and where its dice
// come from. The one place the three modes differ; the match takes one and never asks which.
import type { DiceSupply } from './DiceSupply';
import { DuplicateScenario } from './DuplicateScenario';
import { OwnDice } from './OwnDice';

export type SeatKind = 'human' | 'bot';

export interface ModeRules {
  /** Whether this line-up, in seat order, may play the mode. */
  allows(lineUp: readonly SeatKind[]): boolean;
  /** The dice of a match of `seats` seats and `rounds` rounds. */
  dice(seed: number, seats: number, rounds: number): DiceSupply;
  /** A seat sees the others' cards as at the start of the round, not as they stand (§8.7). */
  readonly opponentsAtRoundStart: boolean;
}

const MAX_SEATS = 4;

const personThenBot = (lineUp: readonly SeatKind[]): boolean =>
  lineUp.length === 2 && lineUp[0] === 'human' && lineUp[1] === 'bot';

/** §7.1: one to four seats, any mix; each seat its own dice. */
export const freeGame: ModeRules = {
  allows: (lineUp) => lineUp.length >= 1 && lineUp.length <= MAX_SEATS,
  dice: (seed, seats) => new OwnDice(seed, seats),
  opponentsAtRoundStart: false,
};

/** §7.2: the person, then one bot; each its own dice. */
export const battle: ModeRules = {
  allows: personThenBot,
  dice: (seed, seats) => new OwnDice(seed, seats),
  opponentsAtRoundStart: false,
};

/** §7.3: the person, then one bot; both from the same scenario — and the bot must not see how the
 * person played the dice it is about to play (§8.1), so the others are seen as at the round's start. */
export const duplicate: ModeRules = {
  allows: personThenBot,
  dice: (seed, _seats, rounds) => new DuplicateScenario(seed, rounds),
  opponentsAtRoundStart: true,
};
