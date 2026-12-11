// Entity (rule): dominance among a decision's options (D-037, D-038). Option a dominates b when, over
// the values the bot reaches — E_0 with one roll left, the μ of its next choice with two (§8.4);
// "score now" a certain V — a is at least as likely as b to reach every value and more likely for
// some (first-order stochastic dominance): better whatever the bot's attitude to risk.
//
// One Judge per decision, over the dice space and the values reached; everything worked out lazily,
// once: the least and the most reached from every kept multiset (a pass like expectation.ts's level);
// the values reached, sorted once into groups; a hold's outcomes as probabilities by group, spread a
// die at a time (exact). Against a certain value the least and the most decide; between two holds
// the tails are compared group by group.
import type { DiceSpace } from './diceSpace';

/** Values closer than this are one value; probabilities closer than this are equal (rounding). */
const EPS = 1e-9;

/** An option as dominance sees it: a hold of the kept multiset `held`, or a certain value now. */
export type Prospect = { readonly kind: 'hold'; readonly held: number } | { readonly kind: 'certain'; readonly value: number };

export class Judge {
  readonly #space: DiceSpace;
  readonly #reached: Float64Array;
  #low: Float64Array | null = null;
  #high: Float64Array | null = null;
  /** The distinct values reached, ascending, and each five-dice multiset's group among them. */
  #groups: { readonly count: number; readonly of: Int32Array } | null = null;
  readonly #outcomes = new Map<number, Float64Array>();
  /** A zeroed array over the space, reused while spreading (left zeroed); made when first needed. */
  #scratch: Float64Array | null = null;

  /** `reached`: the value reached by each five-dice multiset index. */
  constructor(space: DiceSpace, reached: Float64Array) {
    this.#space = space;
    this.#reached = reached;
  }

  /** The least and the most reached from `p`. */
  range(p: Prospect): readonly [number, number] {
    if (p.kind === 'certain') return [p.value, p.value];
    this.#ranges();
    return [(this.#low as Float64Array)[p.held] as number, (this.#high as Float64Array)[p.held] as number];
  }

  /** Whether `a` dominates `b`. */
  dominates(a: Prospect, b: Prospect): boolean {
    const [aLow, aHigh] = this.range(a);
    const [bLow, bHigh] = this.range(b);
    // necessary: at b's least b is sure, so a must be; at b's most b has some chance, so a must
    if (aLow < bLow - EPS || aHigh < bHigh - EPS) return false;
    if (a.kind === 'certain' || b.kind === 'certain') {
      // with a certain side, the ranges decide: given the test above, a is at least as likely to
      // reach every value, and more likely for some exactly when its least or its most is larger
      return aLow > bLow + EPS || aHigh > bHigh + EPS;
    }
    const pa = this.#outcomesOf(a.held);
    const pb = this.#outcomesOf(b.held);
    let ta = 0;
    let tb = 0;
    let strict = false;
    for (let g = pa.length - 1; g >= 0; g--) {
      ta += pa[g] as number;
      tb += pb[g] as number;
      if (ta < tb - EPS) return false;
      if (ta > tb + EPS) strict = true;
    }
    return strict;
  }

  /** The probability of each group of values one reroll from the kept multiset `held`. */
  outcomes(held: number): { readonly values: Float64Array; readonly probs: Float64Array } {
    const probs = this.#outcomesOf(held);
    const values = this.#groupValues();
    const keep = [...probs.keys()].filter((g) => (probs[g] as number) > 0);
    return { values: Float64Array.from(keep, (g) => values[g] as number), probs: Float64Array.from(keep, (g) => probs[g] as number) };
  }

  #outcomesOf(held: number): Float64Array {
    let found = this.#outcomes.get(held);
    if (found) return found;
    const space = this.#space;
    const groups = this.#groupsOf();
    const acc = (this.#scratch ??= new Float64Array(space.count));
    let at = Int32Array.of(held);
    let prob = Float64Array.of(1);
    for (let size = space.size(held); size < 5; size++) {
      const touched: number[] = [];
      for (let i = 0; i < at.length; i++) {
        const k = at[i] as number;
        const p = (prob[i] as number) / space.symbols;
        for (let x = 0; x < space.symbols; x++) {
          const j = space.add(k, x);
          if (acc[j] === 0) touched.push(j);
          acc[j] = (acc[j] as number) + p;
        }
      }
      at = Int32Array.from(touched);
      prob = new Float64Array(at.length);
      for (let i = 0; i < at.length; i++) {
        const j = at[i] as number;
        prob[i] = acc[j] as number;
        acc[j] = 0;
      }
    }
    found = new Float64Array(groups.count);
    for (let i = 0; i < at.length; i++) {
      const g = groups.of[at[i] as number] as number;
      found[g] = (found[g] as number) + (prob[i] as number);
    }
    this.#outcomes.set(held, found);
    return found;
  }

  #ranges(): void {
    if (this.#low) return;
    const space = this.#space;
    const low = new Float64Array(space.count);
    const high = new Float64Array(space.count);
    for (let k = space.count - 1; k >= 0; k--) {
      if (space.size(k) === 5) {
        low[k] = high[k] = this.#reached[k] as number;
        continue;
      }
      let lo = Number.POSITIVE_INFINITY;
      let hi = Number.NEGATIVE_INFINITY;
      for (let x = 0; x < space.symbols; x++) {
        const j = space.add(k, x);
        lo = Math.min(lo, low[j] as number);
        hi = Math.max(hi, high[j] as number);
      }
      low[k] = lo;
      high[k] = hi;
    }
    this.#low = low;
    this.#high = high;
  }

  #groupValuesCache: Float64Array | null = null;

  #groupValues(): Float64Array {
    this.#groupsOf();
    return this.#groupValuesCache as Float64Array;
  }

  #groupsOf(): { readonly count: number; readonly of: Int32Array } {
    if (this.#groups) return this.#groups;
    const full = this.#space.full;
    const sorted = Float64Array.from(full, (k) => this.#reached[k] as number).sort();
    const values: number[] = [];
    for (const v of sorted) if (values.length === 0 || v - (values[values.length - 1] as number) > EPS) values.push(v);
    const groupValues = Float64Array.from(values);
    const of = new Int32Array(this.#space.count);
    for (const k of full) of[k] = groupOf(groupValues, this.#reached[k] as number);
    this.#groupValuesCache = groupValues;
    this.#groups = { count: groupValues.length, of };
    return this.#groups;
  }
}

/** The group whose value `v` is: the last one not above v + EPS (binary search). */
function groupOf(values: Float64Array, v: number): number {
  let lo = 0;
  let hi = values.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if ((values[mid] as number) <= v + EPS) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** An option ranked for dominance: its score U (the order), its mean, and what it is. */
export interface Candidate {
  readonly u: number;
  readonly mu: number;
  readonly prospect: Prospect;
}

/**
 * `sorted`, best first by U, without the options that could be chosen but are dominated (D-037,
 * D-038): the best undominated one and every one within `window` of its U are judged — a hold is
 * dropped when any option dominates it, a score now when a hold does (two scores always order:
 * choosing among boxes is layer 1's, §8.8). Options below the window are kept as they are — never
 * chosen, only named among the alternatives. `exempt` keeps an option whatever (a quirk's, §9.2).
 * Only an option with a larger mean can dominate.
 */
export function undominated<T extends Candidate>(sorted: readonly T[], window: number, judge: Judge, exempt: (c: T) => boolean): T[] {
  const kept: T[] = [];
  let floor = Number.NEGATIVE_INFINITY;
  for (const [i, c] of sorted.entries()) {
    if (kept.length > 0 && c.u < floor) return [...kept, ...sorted.slice(i)];
    const hold = c.prospect.kind === 'hold';
    const beaten =
      !exempt(c) &&
      sorted.some((o) => o !== c && (hold || o.prospect.kind === 'hold') && o.mu > c.mu + EPS && judge.dominates(o.prospect, c.prospect));
    if (beaten) continue;
    if (kept.length === 0) floor = c.u - window;
    kept.push(c);
  }
  return kept;
}
