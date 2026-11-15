// Entity (rule): what rerolling k dice can bring (GAME-DESIGN §8.4) — every multiset of faces, with
// its probability k! / Π c! / 6^k. Order does not matter to any box, so 252 outcomes stand for the
// 7,776 sequences of five dice. Computed once per k, in one fixed order.

export interface Outcome {
  /** How many dice show each face: counts[f − 1] for face f. */
  readonly counts: readonly number[];
  /** The same multiset as one number, Σ counts[f] · 6^f — see `encode`. */
  readonly code: number;
  readonly p: number;
}

const FACES = 6;

/**
 * A multiset of at most five dice as one number: the counts are base-6 digits. Five dice never make
 * a digit carry, so the code of held dice plus the code of an outcome is the code of the result.
 */
export function encode(counts: readonly number[]): number {
  return counts.reduceRight((code, c) => code * FACES + c, 0);
}

export function decode(code: number): number[] {
  const counts: number[] = [];
  for (let f = 0; f < FACES; f++) {
    const c = code % FACES;
    counts.push(c);
    code = (code - c) / FACES;
  }
  return counts;
}

/** The outcomes of rerolling `k` dice, 0 ≤ k ≤ 5. */
export function outcomes(k: number): readonly Outcome[] {
  let cached = CACHE.get(k);
  if (!cached) {
    cached = enumerate(k);
    CACHE.set(k, cached);
  }
  return cached;
}

const CACHE = new Map<number, readonly Outcome[]>();

function factorial(n: number): number {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}

/**
 * Every counts vector of k dice, faces 1 → 6 filled from the most dice on face 1 down. Uncached —
 * `outcomes` is the cached one; tests call this so that each of them runs the computation.
 */
export function enumerate(k: number): Outcome[] {
  let sequences = 1;
  for (let i = 0; i < k; i++) sequences *= FACES;
  const result: Outcome[] = [];
  const counts = new Array<number>(FACES).fill(0);
  const fill = (face: number, left: number): void => {
    if (face === FACES - 1) {
      counts[face] = left;
      const ways = counts.reduce((w, c) => w / factorial(c), factorial(k));
      result.push({ counts: [...counts], code: encode(counts), p: ways / sequences });
      return;
    }
    for (let c = left; c >= 0; c--) {
      counts[face] = c;
      fill(face + 1, left - c);
    }
  };
  fill(0, k);
  return result;
}
