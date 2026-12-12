import { describe, expect, it } from 'vitest';
import { createRng, deriveSeed, PURPOSE, uniformBelow } from '../../../src/random/rng';

function take(seed: number, n: number): number[] {
  const rng = createRng(seed);
  return Array.from({ length: n }, () => rng.nextUint32());
}

describe('G1 — same seed, same sequence', () => {
  it('gives the same first 1,000 outputs every time', () => {
    expect(take(20261112, 1000)).toEqual(take(20261112, 1000));
  });

  // Known answers from sfc32_oracle.py, an independent implementation of the specification in
  // rng.ts's header. A change to the algorithm or the seeding cannot pass this.
  it.each([
    [0, [1338548054, 2499804003, 2743868851, 1211391675, 2275834961, 2303145534, 2702215350, 1526814281]],
    [1, [1151041103, 1990438114, 272676157, 1346144161, 1089960743, 2985629553, 3675045261, 3907367330]],
    [42, [3398404915, 1005869237, 3374281156, 3607449440, 1027529781, 1510388910, 3016766317, 2752474286]],
    [4294967295, [2773186149, 285779518, 3244976120, 1405599885, 3008500766, 1873214167, 771048900, 1649698533]],
  ])('seed %i gives the known first eight outputs', (seed, expected) => {
    expect(take(seed, 8)).toEqual(expected);
  });

  it('outputs are 32-bit unsigned integers', () => {
    for (const x of take(7, 1000)) {
      expect(Number.isInteger(x) && x >= 0 && x <= 0xffffffff).toBe(true);
    }
  });
});

describe('G2 — different seeds, different sequences', () => {
  it('seeds 0…9,999 all start differently', () => {
    const starts = new Set<string>();
    for (let seed = 0; seed < 10_000; seed++) starts.add(take(seed, 4).join(','));
    expect(starts.size).toBe(10_000);
  });
});

describe('G3 — no repetition', () => {
  it('the first 1,000 outputs have no period of 1…999', () => {
    const out = take(20261112, 2000);
    const periods: number[] = [];
    for (let p = 1; p < 1000; p++) {
      let repeats = true;
      for (let i = 0; i < 1000 && repeats; i++) repeats = out[i] === out[i + p];
      if (repeats) periods.push(p);
    }
    expect(periods).toEqual([]);
  });
});

describe('G8 — the seed is checked where it enters', () => {
  it.each([-1, 0.5, 2 ** 32, Number.NaN, Number.POSITIVE_INFINITY])('refuses %s', (seed) => {
    expect(() => createRng(seed)).toThrow(RangeError);
  });

  it.each([0, 2 ** 32 - 1])('accepts %s', (seed) => {
    expect(() => createRng(seed)).not.toThrow();
  });
});

describe('G9 — uniform draw in 0…n−1 without modulo bias', () => {
  function stream(values: number[]): () => number {
    return () => {
      const v = values.shift();
      if (v === undefined) throw new Error('stream ran out');
      return v;
    };
  }

  it('maps a raw value below the cut-off by remainder', () => {
    expect(uniformBelow(6, stream([0]))).toBe(0);
    expect(uniformBelow(6, stream([13]))).toBe(1);
    expect(uniformBelow(6, stream([4_294_967_291]))).toBe(5);
  });

  it('discards a raw value from the incomplete top block and uses the next', () => {
    // 2³² = 715,827,882 × 6 + 4: the top four values 4,294,967,292…295 would favour 0…3.
    const next = stream([4_294_967_292, 4_294_967_295, 8]);
    expect(uniformBelow(6, next)).toBe(2);
  });

  it('for 18, the incomplete top block also starts at 4,294,967,292', () => {
    // 2³² = 238,609,294 × 18 + 4.
    expect(uniformBelow(18, stream([4_294_967_291]))).toBe(17);
    expect(uniformBelow(18, stream([4_294_967_292, 5]))).toBe(5);
  });

  it('takes any bound up to 2³²: at 2³² every raw value is its own result', () => {
    expect(uniformBelow(1, stream([4_294_967_295]))).toBe(0);
    expect(uniformBelow(2 ** 32, stream([4_294_967_295]))).toBe(4_294_967_295);
  });

  it('refuses a bound that is not an integer 1 … 2³², before drawing (above 2³² no value is ever accepted)', () => {
    for (const n of [0, -1, 1.5, Number.NaN, 2 ** 32 + 1, 2 ** 33]) {
      let draws = 0;
      expect(() => uniformBelow(n, () => (draws += 1, 0))).toThrow(RangeError);
      expect(draws).toBe(0);
    }
  });
});

describe('M9 — keyed seeds: deriveSeed', () => {
  // Known answers from sfc32_oracle.py, written from the keyed-seed specification in rng.ts's header.
  it.each([
    [[0, 1, 0], 1079472227],
    [[0, 1, 1], 1961048006],
    [[42, 1, 3], 3077939402],
    [[42, 2], 3433579260],
    [[4294967295, 2], 2527132011],
    [[7, 9, 8, 7], 493869035],
  ])('deriveSeed(%j) gives the known answer', (args, expected) => {
    const [seed = 0, purpose = 0, ...keys] = args;
    expect(deriveSeed(seed, purpose, ...keys)).toBe(expected);
  });

  it('the purposes are distinct', () => {
    const values = Object.values(PURPOSE);
    expect(new Set(values).size).toBe(values.length);
  });

  it('for match seeds 0…9,999: the seats 0…3 and the scenario get five different seeds', () => {
    for (let seed = 0; seed < 10_000; seed++) {
      const derived = [0, 1, 2, 3].map((seat) => deriveSeed(seed, PURPOSE.dice, seat));
      derived.push(deriveSeed(seed, PURPOSE.scenario));
      expect(new Set(derived).size).toBe(5);
    }
  });

  it('for one purpose and key, different match seeds give different seeds', () => {
    const seeds = new Set<number>();
    for (let seed = 0; seed < 10_000; seed++) seeds.add(deriveSeed(seed, PURPOSE.dice, 1));
    expect(seeds.size).toBe(10_000);
  });

  it.each([-1, 0.5, 2 ** 32, Number.NaN])('refuses %s as the match seed, a purpose or a key', (bad) => {
    expect(() => deriveSeed(bad, PURPOSE.dice, 0)).toThrow(RangeError);
    expect(() => deriveSeed(0, bad)).toThrow(RangeError);
    expect(() => deriveSeed(0, PURPOSE.dice, bad)).toThrow(RangeError);
  });
});
