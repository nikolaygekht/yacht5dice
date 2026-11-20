// Entity (rule): the bot's own random streams (GAME-DESIGN §8.7) — keyed off the match seed by
// purpose, seat, round and rolls used, apart from the dice's. Whoever holds the seed (the match's
// controller, the composition root) derives them; the bot gets only the streams, never the seed.
import { createRng, deriveSeed, PURPOSE, type Rng } from '../random/rng';

/** What one decision may draw from: layer 1's choice, layer 3's quirks. */
export interface BotStreams {
  readonly choice: Rng;
  readonly quirk: Rng;
}

/** The mood stream of the bot in `seat`, for the whole match. */
export function moodStream(seed: number, seat: number): Rng {
  return createRng(deriveSeed(seed, PURPOSE.botMood, seat));
}

/** The streams of the decision of `seat` in `round` after `rollsUsed` rolls. */
export function decisionStreams(seed: number, seat: number, round: number, rollsUsed: number): BotStreams {
  return {
    choice: createRng(deriveSeed(seed, PURPOSE.botChoice, seat, round, rollsUsed)),
    quirk: createRng(deriveSeed(seed, PURPOSE.botQuirk, seat, round, rollsUsed)),
  };
}
