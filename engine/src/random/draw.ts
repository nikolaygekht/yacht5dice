// Entity (rule): draws from a seeded stream (GAME-DESIGN §8.8) — a uniform, a weighted choice, and a
// truncated normal — with arithmetic that is the same in every engine (D-019): a 32-bit word scaled,
// sums and comparisons; the normal is the Irwin–Hall sum of 12 uniforms minus 6, no log or cos.
import type { Rng } from './rng';

const TWO_POW_32 = 0x1_0000_0000;

/** A uniform in [0, 1): the stream's next word over 2³². */
export function uniform(rng: Rng): number {
  return rng.nextUint32() / TWO_POW_32;
}

/** An index drawn with probability proportional to its weight (weights ≥ 0, not all 0). */
export function weightedIndex(weights: readonly number[], rng: Rng): number {
  const total = weights.reduce((s, w) => s + w, 0);
  const r = uniform(rng) * total;
  let running = 0;
  for (let i = 0; i < weights.length; i++) {
    running += weights[i] as number;
    if (running > r) return i;
  }
  return weights.length - 1; // rounding at the very top
}

/** A normal with this σ, truncated at ±2σ: redrawn beyond it. */
export function truncatedNormal(rng: Rng, sigma: number): number {
  for (;;) {
    let z = -6;
    for (let i = 0; i < 12; i++) z += uniform(rng);
    if (z >= -2 && z <= 2) return z * sigma;
  }
}
