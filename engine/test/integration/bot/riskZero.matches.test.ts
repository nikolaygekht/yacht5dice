// A regression snapshot (DEV_APPROACH §4: it guards against unintended change, it never proves
// correctness) — step 013: the bots' decisions at λ = 0 — alone, no mood, no randomness — are
// unchanged bit for bit by a new risk criterion, so the Magister's tables, computed at λ = 0, stand.
// The fixture was written by the engine at 30ffb3d, before the change, and again at step 028 when
// the free Joker (D-053) changed what a Yacht on a filled Yacht box scores (data/riskZero.ts).
import { describe, expect, it } from 'vitest';
import { RISK_ZERO } from '../../support/calm';
import { RISK_ZERO_SNAPSHOT } from './data/riskZero';

/** A line without its alternatives: they name the next-best, and dominated ones are no longer among them (D-038). */
const decided = (line: string): string => line.replace(/ \| .* \| /, ' | ');

describe('the bots at λ = 0 — a regression snapshot (step 013)', { timeout: 120_000 }, () => {
  it('decide exactly as the snapshot: every action, its value and its targets, bit for bit', () => {
    expect(RISK_ZERO().map(decided)).toEqual(RISK_ZERO_SNAPSHOT.map(decided));
  });
});
