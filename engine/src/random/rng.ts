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
//
//   Keyed seeds (GAME-DESIGN §8.7) — a seed for one purpose of a match, so that the dice of each
//   seat, the Duplicate scenario and the bot never share a stream:
//     deriveSeed(seed, purpose, k1, …):  h = seed;  for each word w of (purpose, k1, …):
//                                         h = fmix32((h + 0x9E3779B9) ^ w);  return h
//     fmix32:  z = (z ^ (z >>> 16)) · 0x85EBCA6B;  z = (z ^ (z >>> 13)) · 0xC2B2AE35;  z ^ (z >>> 16)
//   Every argument is an integer in 0 … 2³² − 1. For fixed purpose and keys, seed → result is a
//   bijection: two match seeds never give the same derived seed.

export interface Rng {
  /** The next output: an integer in 0 … 2³² − 1. */
  nextUint32(): number;
}

const TWO_POW_32 = 0x1_0000_0000;

function checkWord(word: number, what: string): void {
  if (!Number.isInteger(word) || word < 0 || word >= TWO_POW_32) {
    throw new RangeError(`${what} is an integer in 0 … 2^32 − 1, not ${word}`);
  }
}

/** murmur3's finaliser; a bijection on 32-bit words. */
function fmix32(z: number): number {
  z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
  return (z ^ (z >>> 16)) | 0;
}

/** A generator for `seed`, an integer in 0 … 2³² − 1. Anything else is refused. */
export function createRng(seed: number): Rng {
  checkWord(seed, 'a seed');
  let x = seed | 0;
  const splitmix32 = (): number => {
    x = (x + 0x9e3779b9) | 0;
    return fmix32(x);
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
 * more likely than another. `n` is an integer 1 … 2³²: above 2³² no raw value would ever be
 * accepted, so it is refused before the first draw.
 */
export function uniformBelow(n: number, next: () => number): number {
  if (!Number.isInteger(n) || n < 1 || n > TWO_POW_32) throw new RangeError(`the bound must be an integer 1 … 2³², not ${n}`);
  const limit = TWO_POW_32 - (TWO_POW_32 % n);
  for (;;) {
    const r = next();
    if (r < limit) return r % n;
  }
}

/** The purposes a match draws randomness for — one place, so no two share a stream. */
export const PURPOSE = { dice: 1, scenario: 2, simulation: 3, botChoice: 4, botQuirk: 5, botMood: 6, order: 7 } as const;

/** A seed for one purpose of a match (header: keyed seeds). Arguments are integers in 0 … 2³² − 1. */
export function deriveSeed(seed: number, purpose: number, ...keys: number[]): number {
  checkWord(seed, 'a seed');
  let h = seed | 0;
  for (const word of [purpose, ...keys]) {
    checkWord(word, 'a purpose or key');
    h = fmix32(((h + 0x9e3779b9) | 0) ^ word);
  }
  return h >>> 0;
}
