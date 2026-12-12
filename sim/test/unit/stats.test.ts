import { describe, expect, it } from 'vitest';
import { classicRules, colorRules } from '@yacht/engine';
import type { MatchResult } from '../../src/playMatch';
import { paired, profileStats, wilson, winShare } from '../../src/stats';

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

describe('fewer than two observations are not precise (CODEX-REVIEW #6)', () => {
  // one observation has no sample variance: its half-width is unknown, so infinite — as Tally's
  it('a profile, a duel and a pair over one match: the half-width infinite', () => {
    expect(profileStats(classicRules, [result(0, 200)]).halfWidth).toBe(Number.POSITIVE_INFINITY);
    expect(winShare([{ grands: [2, 1] }]).halfWidth).toBe(Number.POSITIVE_INFINITY);
    expect(paired([200], [190]).halfWidth).toBe(Number.POSITIVE_INFINITY);
  });

  it('two are enough', () => {
    expect(Number.isFinite(profileStats(classicRules, [result(0, 200), result(1, 210)]).halfWidth)).toBe(true);
    expect(Number.isFinite(winShare([{ grands: [2, 1] }, { grands: [1, 2] }]).halfWidth)).toBe(true);
    expect(Number.isFinite(paired([200, 210], [190, 190]).halfWidth)).toBe(true);
  });
});

describe('Yachts are counted by the rules’ points, not by 50 and 100 (CODEX-REVIEW C)', () => {
  it('a Yacht at 60 and one bonus of 80 are two Yachts', () => {
    const rules = { ...classicRules, points: { ...classicRules.points, yacht: 60 }, yachtBonus: 80 };
    expect(profileStats(rules, [result(0, 300, { yacht: 60, yachtBonus: 80 })]).yachtsPerMatch).toBe(2);
  });
});

describe('T7 — a duel’s win share (§10.3: “beats … in ≥ 60% of 1-on-1 matches”)', () => {
  const duel = (index: number, a: number, b: number) => ({ index, first: (index % 2) as 0 | 1, grands: [a, b] as const });

  it('the share A wins, a tie half, with the 95% half-width over the duels’ 1, ½, 0', () => {
    // 1, 0, ½, 1, 0: mean 0.5; sample variance (4 × ¼) / 4 = ¼ (two losses, so a tie scored as a loss would show)
    const w = winShare([duel(0, 200, 190), duel(1, 100, 150), duel(2, 120, 120), duel(3, 300, 10), duel(4, 80, 90)]);
    expect(w.duels).toBe(5);
    expect(w.share).toBe(0.5);
    expect(w.halfWidth).toBeCloseTo((1.96 * 0.5) / Math.sqrt(5), 12);
    // and each side's mean
    expect(w.meanA).toBe((200 + 100 + 120 + 300 + 80) / 5);
    expect(w.meanB).toBe((190 + 150 + 120 + 10 + 90) / 5);
  });
});

describe('K4 — two profiles over the same seeds, match by match (§10.3: the Magister’s cost of randomness)', () => {
  it('the mean of the differences and its 95% half-width from their own σ', () => {
    // differences 2, 0, 3, 5: mean 2.5; sample variance (0.25 + 6.25 + 0.25 + 6.25) / 3 = 13 / 3
    const d = paired([10, 12, 14, 20], [8, 12, 11, 15]);
    expect(d.n).toBe(4);
    expect(d.mean).toBe(2.5);
    expect(d.halfWidth).toBeCloseTo((1.96 * Math.sqrt(13 / 3)) / 2, 12);
  });

  it('a constant difference is exact, however far apart the matches are', () => {
    // unpaired, these two would have a σ of about 80 each; paired, none
    expect(paired([100, 300, 150], [97, 297, 147])).toEqual({ n: 3, mean: 3, halfWidth: 0 });
  });
});

describe('wilson', () => {
  it('none of 1000: from 0 to about 0.38% — the rule of three, 3/n, as a check', () => {
    const { low, high } = wilson(0, 1000);
    expect(low).toBe(0);
    expect(high).toBeCloseTo(0.00383, 4);
  });

  it('half of 100: 40.4% to 59.6% (the textbook value)', () => {
    const { low, high } = wilson(50, 100);
    expect(low).toBeCloseTo(0.4038, 3);
    expect(high).toBeCloseTo(0.5962, 3);
  });

  it('no observations: nothing known', () => {
    expect(wilson(0, 0)).toEqual({ low: 0, high: 1 });
  });
});
