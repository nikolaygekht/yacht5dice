import { describe, expect, it } from 'vitest';
import { classicRules, colorRules } from '@yacht/engine';
import type { MatchResult } from '../../src/playMatch';
import { headToHead, profileStats } from '../../src/stats';

/** A Classic match result with the given grand total, Yacht box, Yacht bonus and zeros. */
function result(index: number, grand: number, opts: { yacht?: number; yachtBonus?: number; upperBonus?: number; zeros?: number; ms?: number[] } = {}): MatchResult {
  const scores = classicRules.boxes.map((box, i) => (box === 'yacht' ? (opts.yacht ?? 0) : i < (opts.zeros ?? 0) ? 0 : 10));
  return {
    index,
    scores,
    upperBonus: opts.upperBonus ?? 0,
    yachtBonus: opts.yachtBonus ?? 0,
    colorYachtBonus: 0,
    grand,
    observations: { reserve: [], upper: [] },
    decisionMs: opts.ms ?? [1],
  };
}

describe('S7 — a profile’s report (§10.2)', () => {
  // the data is deliberately lopsided: a share of ½ or a symmetric tally would hide a flipped test
  const results = [
    result(0, 200, { yacht: 50, upperBonus: 35, ms: [3, 1, 2] }),
    result(1, 240, { yachtBonus: 100, ms: [10] }),
    result(2, 160, { zeros: 2, ms: [6, 5] }),
    result(3, 200, { ms: [9, 4, 8, 7] }),
  ];
  const s = profileStats(classicRules, results);

  it('mean and σ of the grand total, with the half-width of the mean', () => {
    // 200, 240, 160, 200: mean 200; sample σ = √(3200 / 3)
    expect(s.matches).toBe(4);
    expect(s.mean).toBe(200);
    expect(s.sigma).toBeCloseTo(Math.sqrt(3200 / 3), 12);
    expect(s.halfWidth).toBeCloseTo((1.96 * Math.sqrt(3200 / 3)) / 2, 12);
  });

  it('upper bonus share, Yachts a match, share of zeros', () => {
    expect(s.upperBonus).toBe(0.25);
    // a Yacht scored in its box counts one; each Yacht bonus one more: 1 + 1 + 0 + 0 over 4
    expect(s.yachtsPerMatch).toBe(0.5);
    // zeros: Yacht in matches 1, 2, 3; Aces and Twos in match 2 — 5 of 4 × 13 boxes
    expect(s.zeroShare).toBeCloseTo(5 / 52, 12);
  });

  it('decision time: p50 and p95 over every decision, in whatever order they came', () => {
    // 1…10 ms: p50 the 5th of 10 (nearest rank), p95 the 10th
    expect(s.decisionP50).toBe(5);
    expect(s.decisionP95).toBe(10);
  });

  it('Color: the share of colour boxes that scored; Classic has none', () => {
    const scores = colorRules.boxes.map((box) => (box === 'redFlush' ? 35 : (['blueFlush', 'greenFlush', 'colorFullHouse'] as string[]).includes(box) ? 0 : 10));
    expect(profileStats(colorRules, [{ ...result(0, 300), scores }]).colourScored).toBe(0.25);
    expect(s.colourScored).toBeNaN();
  });
});

describe('S7 — head-to-head from solo matches on the same seeds (until 007)', () => {
  it('the share A beats B, a tie half each, over the indexes both played', () => {
    const a = [result(0, 200), result(1, 250), result(2, 180), result(3, 300), result(4, 300)];
    const b = [result(0, 190), result(1, 260), result(2, 180), result(3, 100)];
    // index 0 A, 1 B, 2 tie, 3 A: (1 + 0 + 0.5 + 1) / 4
    expect(headToHead(a, b)).toBeCloseTo(2.5 / 4, 12);
  });
});
