import { describe, expect, it } from 'vitest';
import { choose, chooseOrForced, type Option } from '../../../src/bot/choose';
import { exp } from '../../../src/random/exp';
import { createRng, type Rng } from '../../../src/random/rng';

const words = (...us: number[]): Rng => {
  let i = 0;
  return { nextUint32: () => Math.floor((us[i++] ?? 0) * 0x1_0000_0000) };
};
const opts = (...us: number[]): Option[] => us.map((u, i) => ({ choice: { action: { kind: 'hold', mask: i }, value: u }, u }));

describe('R4 — layer 1: choosing among near-equals (§8.8)', () => {
  it('T = 0, or no stream: the best, regret 0', () => {
    expect(choose(opts(10, 9.9), 0, 3, words(0.99))).toEqual({ index: 0, regret: 0 });
    expect(choose(opts(10, 9.9), 2, 3)).toEqual({ index: 0, regret: 0 });
  });

  it('the candidates within cutoffK × T, weighted exp(ΔU / T): the draw picks by the running weight', () => {
    // T 1, cutoff 3: 10 and 9 are candidates, 6.9 is not; weights 1 and e⁻¹, total 1.3679
    const o = opts(10, 9, 6.9);
    const split = 1 / (1 + exp(-1)); // 0.7311: below it the first, above it the second
    expect(choose(o, 1, 3, words(split - 0.001))).toEqual({ index: 0, regret: 0 });
    expect(choose(o, 1, 3, words(split + 0.001))).toEqual({ index: 1, regret: 1 });
    expect(choose(o, 1, 3, words(0.9999))).toEqual({ index: 1, regret: 1 });
  });

  it('never beyond the cutoff, over many draws', () => {
    const o = opts(10, 9.5, 9.1, 8.9, 0);
    const rng = createRng(4);
    const picked = new Set(Array.from({ length: 5000 }, () => choose(o, 0.3, 3, rng).index));
    // cutoff 0.9: only 10, 9.5 and 9.1
    expect([...picked].sort()).toEqual([0, 1, 2]);
  });

  it('one candidate: no draw at all', () => {
    let drawn = 0;
    const counting: Rng = { nextUint32: () => (drawn++, 0) };
    expect(choose(opts(10, 2), 1, 3, counting)).toEqual({ index: 0, regret: 0 });
    expect(drawn).toBe(0);
  });
});

describe('R4 — layer 1 at its edges', () => {
  it('T = 0 with a tie: the first, no draw', () => {
    let drawn = 0;
    const counting: Rng = { nextUint32: () => (drawn++, 0xffff_ffff) };
    expect(choose(opts(10, 10), 0, 3, counting)).toEqual({ index: 0, regret: 0 });
    expect(drawn).toBe(0);
  });

  it('weights by the difference from the best, not the values: scores in the hundreds do not overflow', () => {
    // 400 and 399 at T 1: weights 1 and e⁻¹, as for 10 and 9 — a draw at 0.1 the first, at 0.9 the second
    expect(choose(opts(400, 399), 1, 3, words(0.1))).toEqual({ index: 0, regret: 0 });
    expect(choose(opts(400, 399), 1, 3, words(0.9))).toEqual({ index: 1, regret: 1 });
  });
});

describe('chooseOrForced — a quirk’s forced option, or layer 1’s draw (step 018)', () => {
  const counting = (inner: Rng) => {
    let draws = 0;
    return { rng: { nextUint32: () => (draws++, inner.nextUint32()) }, draws: () => draws };
  };

  it('forced: that option, its regret from the best, and no draw — even beyond the cutoff', () => {
    const c = counting(words(0.5));
    expect(chooseOrForced(opts(10, 9, 2), 2, 1, 3, c.rng)).toEqual({ index: 2, regret: 8 });
    expect(c.draws()).toBe(0);
  });

  it('not forced: exactly layer 1’s choice, with the same draws', () => {
    const o = opts(10, 9, 6.9);
    for (const u of [0.1, 0.8, 0.9999]) {
      const a = counting(words(u));
      const b = counting(words(u));
      expect(chooseOrForced(o, -1, 1, 3, a.rng)).toEqual(choose(o, 1, 3, b.rng));
      expect(a.draws()).toBe(b.draws());
    }
    expect(chooseOrForced(o, -1, 1, 3)).toEqual({ index: 0, regret: 0 });
  });
});
