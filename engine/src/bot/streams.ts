// Entity (rule): the bot's own random streams (GAME-DESIGN §8.7) — keyed off the match seed by
// purpose, seat, round and rolls used, apart from the dice's. Whoever holds the seed (the match's
// controller, the composition root) derives them; the bot gets only the streams, never the seed.
import { createRng, deriveSeed, PURPOSE, type Rng } from '../random/rng';

/** What one decision may draw from: layer 1's choice, layer 3's quirks. */
export interface BotStreams {
  readonly choice: Rng;
  readonly quirk: Rng;
}

/**
 * The seeds of one decision's streams. Numbers cross to a worker where generators cannot; they are
 * the match seed in another form, so only a seed-holder keeps them — the controller, the worker's
 * decoder — and the bot is handed `streamsFrom(seeds)` (D-029).
 */
export interface DecisionSeeds {
  readonly choice: number;
  readonly quirk: number;
}

/** The seed of the mood of the bot in `seat`, for the whole match. */
export function moodSeed(seed: number, seat: number): number {
  return deriveSeed(seed, PURPOSE.botMood, seat);
}

/** The mood stream of the bot in `seat`, for the whole match. */
export function moodStream(seed: number, seat: number): Rng {
  return createRng(moodSeed(seed, seat));
}

/** The seeds of the decision of `seat` in `round` after `rollsUsed` rolls. */
export function decisionSeeds(seed: number, seat: number, round: number, rollsUsed: number): DecisionSeeds {
  return {
    choice: deriveSeed(seed, PURPOSE.botChoice, seat, round, rollsUsed),
    quirk: deriveSeed(seed, PURPOSE.botQuirk, seat, round, rollsUsed),
  };
}

/** The streams the seeds give. */
export function streamsFrom(seeds: DecisionSeeds): BotStreams {
  return { choice: createRng(seeds.choice), quirk: createRng(seeds.quirk) };
}

/** The streams of the decision of `seat` in `round` after `rollsUsed` rolls. */
export function decisionStreams(seed: number, seat: number, round: number, rollsUsed: number): BotStreams {
  return streamsFrom(decisionSeeds(seed, seat, round, rollsUsed));
}
