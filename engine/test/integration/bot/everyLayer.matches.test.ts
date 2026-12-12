// A regression snapshot (DEV_APPROACH §4: it guards against unintended change, it never proves
// correctness) — step 018: Bot.#decide split into its steps changes no decision. Every layer on:
// mood, layer 1, quirks, the standings; each profile against the Magister and against Timmy, Classic
// and Color; every field of every decision, a SHA-256 a match (support/everyLayer.ts). The fixture was
// written by the engine before the refactor (data/everyLayer.ts).
import { describe, expect, it } from 'vitest';
import { everyLayer } from '../../support/everyLayer';
import { EVERY_LAYER_BEFORE_018 } from './data/everyLayer';

describe('every decision with every layer on — a regression snapshot (step 018)', { timeout: 120_000 }, () => {
  it('equals the engine’s before the refactor, match by match', () => {
    expect(everyLayer()).toEqual(EVERY_LAYER_BEFORE_018);
  });
});
