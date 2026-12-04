import { describe, expect, it } from 'vitest';
import { decisionSeeds, decisionStreams, moodSeed, moodStream, streamsFrom } from '../../../src/bot/streams';
import { createRng, deriveSeed, PURPOSE, type Rng } from '../../../src/random/rng';

const words = (rng: Rng, n = 4) => Array.from({ length: n }, () => rng.nextUint32());

describe('the bot’s seeds as numbers (§8.7, D-029)', () => {
  it('a decision’s seeds are the match seed keyed by purpose, seat, round and rolls used', () => {
    expect(decisionSeeds(9, 1, 3, 2)).toEqual({
      choice: deriveSeed(9, PURPOSE.botChoice, 1, 3, 2),
      quirk: deriveSeed(9, PURPOSE.botQuirk, 1, 3, 2),
    });
  });

  it('the mood’s seed is the match seed keyed by the seat alone', () => {
    expect(moodSeed(2026, 1)).toBe(deriveSeed(2026, PURPOSE.botMood, 1));
  });

  it('streams built from the seeds draw what the streams of the match seed draw', () => {
    const fromSeeds = streamsFrom(decisionSeeds(9, 1, 3, 2));
    const direct = decisionStreams(9, 1, 3, 2);
    expect(words(fromSeeds.choice)).toEqual(words(direct.choice));
    expect(words(fromSeeds.quirk)).toEqual(words(direct.quirk));
    expect(words(createRng(moodSeed(2026, 1)))).toEqual(words(moodStream(2026, 1)));
  });
});
