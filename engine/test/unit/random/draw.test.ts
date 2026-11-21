import { describe, expect, it } from 'vitest';
import { exp } from '../../../src/random/exp';
import { truncatedNormal, uniform, weightedIndex } from '../../../src/random/draw';
import { createRng, type Rng } from '../../../src/random/rng';

/** A stream that hands out the given 32-bit words in order. */
const scripted = (...words: number[]): Rng => {
  let i = 0;
  return { nextUint32: () => words[i++] ?? 0 };
};
const TWO_POW_32 = 0x1_0000_0000;

describe('R1 — our own exp: + − × / only, the same bits in every engine (D-019)', () => {
  it('within 2 ulp of Math.exp across [−50, 5] (Math.exp only as the oracle here)', () => {
    for (let x = -50; x <= 5; x += 0.0137) {
      const want = Math.exp(x);
      expect(Math.abs(exp(x) - want) / want).toBeLessThan(4.5e-16);
    }
  });

  it('exact where it must be: exp(0) = 1; tiny and huge ends', () => {
    expect(exp(0)).toBe(1);
    expect(exp(-1000)).toBe(0);
    expect(exp(1000)).toBe(Number.POSITIVE_INFINITY);
    expect(exp(-700)).toBeGreaterThan(0);
    // the last finite stretch is computed, not cut off
    expect(exp(709.78)).toBe(Math.exp(709.78));
    expect(Number.isFinite(exp(709.78))).toBe(true);
  });

  it('non-decreasing over a fine grid near 0, where layer 1 uses it', () => {
    let last = 0;
    for (let x = -3; x <= 0; x += 1e-4) {
      const y = exp(x);
      expect(y).toBeGreaterThanOrEqual(last);
      last = y;
    }
  });
});

describe('R1 — draws from a stream', () => {
  it('a uniform in [0, 1): the word over 2³²', () => {
    expect(uniform(scripted(0))).toBe(0);
    expect(uniform(scripted(TWO_POW_32 / 4))).toBe(0.25);
    expect(uniform(scripted(TWO_POW_32 - 1))).toBeLessThan(1);
  });

  it('a weighted index: the draw times the total, the first weight whose running sum passes it', () => {
    const w = [1, 2, 1]; // total 4
    expect(weightedIndex(w, scripted(0))).toBe(0);
    expect(weightedIndex(w, scripted(TWO_POW_32 / 4))).toBe(1); // 1.0: not past 1 (the first), past 0 — the second
    expect(weightedIndex(w, scripted((TWO_POW_32 / 4) * 3))).toBe(2); // 3.0
    expect(weightedIndex(w, scripted(TWO_POW_32 - 1))).toBe(2);
    expect(weightedIndex([5], scripted(TWO_POW_32 - 1))).toBe(0);
  });

  it('a truncated normal: σ given, never beyond ±2σ, centred, σ shrunk by the truncation to ≈ 0.88', () => {
    const rng = createRng(2026);
    const xs = Array.from({ length: 20_000 }, () => truncatedNormal(rng, 0.5));
    expect(Math.max(...xs.map(Math.abs))).toBeLessThanOrEqual(1);
    const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
    const sd = Math.sqrt(xs.reduce((s, x) => s + (x - mean) ** 2, 0) / (xs.length - 1));
    expect(Math.abs(mean)).toBeLessThan(0.01);
    // a normal truncated at ±2σ keeps σ × 0.880
    expect(sd / 0.5).toBeCloseTo(0.88, 1);
  });

  it('the truncation’s edges belong to the normal: z = −2 and z = +2 exactly are kept', () => {
    const half = TWO_POW_32 / 2;
    const threeQuarters = (TWO_POW_32 / 4) * 3;
    // eight halves and four zeros sum to 4: z = 4 − 6 = −2; four halves and eight ¾ sum to 8: z = +2
    expect(truncatedNormal(scripted(...Array<number>(8).fill(half), 0, 0, 0, 0), 0.5)).toBe(-1);
    expect(truncatedNormal(scripted(...Array<number>(4).fill(half), ...Array<number>(8).fill(threeQuarters)), 0.5)).toBe(1);
  });

  it('the same stream, the same draws', () => {
    const a = createRng(7);
    const b = createRng(7);
    expect(Array.from({ length: 50 }, () => truncatedNormal(a, 1))).toEqual(Array.from({ length: 50 }, () => truncatedNormal(b, 1)));
  });
});
