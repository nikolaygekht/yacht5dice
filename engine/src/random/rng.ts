// Entity (rule): the seeded random generator. Same seed, same sequence, in every JavaScript engine:
// only 32-bit integer operations, which ECMAScript defines exactly (GAME-DESIGN §8.7,
// BUILD-PLAN §3.2).
//
// Specification — the independent oracle (test/unit/random/sfc32_oracle.py) follows this text:
//
//   sfc32, Chris Doty-Humphrey's Small Fast Counting generator (PractRand), 32-bit variant.
//   State: a, b, c and a counter d. All arithmetic modulo 2³².
//     next:  t = a + b + d;  d = d + 1;  a = b ^ (b >>> 9);  b = c + (c << 3);
//            c = ((c << 21) | (c >>> 11)) + t;  return t
//   The counter guarantees a period of at least 2³² outputs.
//
//   Seeding from a 32-bit seed s: a, b, c are three successive outputs of SplitMix32 started at s
//     splitmix32:  x = x + 0x9E3779B9;  z = x;  z = (z ^ (z >>> 16)) · 0x85EBCA6B;
//                  z = (z ^ (z >>> 13)) · 0xC2B2AE35;  return z ^ (z >>> 16)
//   then d = 1, and the first 15 outputs are discarded.

export interface Rng {
  /** The next output: an integer in 0 … 2³² − 1. */
  nextUint32(): number;
}

const TWO_POW_32 = 0x1_0000_0000;

/** A generator for `seed`, an integer in 0 … 2³² − 1. Anything else is refused. */
export function createRng(seed: number): Rng {
  if (!Number.isInteger(seed) || seed < 0 || seed >= TWO_POW_32) {
    throw new RangeError(`a seed is an integer in 0 … 2^32 − 1, not ${seed}`);
  }
  let x = seed | 0;
  const splitmix32 = (): number => {
    x = (x + 0x9e3779b9) | 0;
    let z = x;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
    return (z ^ (z >>> 16)) | 0;
  };
  let a = splitmix32();
  let b = splitmix32();
  let c = splitmix32();
  let d = 1;
  const next = (): number => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (((c << 21) | (c >>> 11)) + t) | 0;
    return t >>> 0;
  };
  for (let i = 0; i < 15; i++) next();
  return { nextUint32: next };
}

/**
 * A uniform integer in 0 … n − 1 from a source of uniform 32-bit integers, by rejection: a raw
 * value in the incomplete top block (2³² is not a multiple of n) is discarded, so no result is
 * more likely than another.
 */
export function uniformBelow(n: number, next: () => number): number {
  const limit = TWO_POW_32 - (TWO_POW_32 % n);
  for (;;) {
    const r = next();
    if (r < limit) return r % n;
  }
}
