// A regression snapshot (DEV_APPROACH §4: it guards against unintended change, it never proves
// correctness) — step 018: Bot.#decide split into its steps changes no decision. Every layer on:
// mood, layer 1, quirks, the standings; each profile against the Magister and against Timmy, Classic
// and Color; every field of every decision, a digest a match (support/everyLayer.ts). The fixture was
// written by the engine before the refactor, and again at step 028 when the free Joker (D-053) moved
// 72 of its 80 matches, each first after the deciding bot's Yacht box was filled (data/everyLayer.ts).
import { describe, expect, it } from 'vitest';
import { everyLayer } from '../../support/everyLayer';
import { EVERY_LAYER } from './data/everyLayer';

describe('every decision with every layer on — a regression snapshot (step 018)', { timeout: 120_000 }, () => {
  it('equals the snapshot, match by match', () => {
    expect(everyLayer()).toEqual(EVERY_LAYER);
  });
});
