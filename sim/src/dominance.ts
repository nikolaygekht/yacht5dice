// Entity (rule): the dominance oracle of step 013 — for a hold, the distribution of the value the
// bot reaches by it, worked out by brute force over the rerolled dice (every multiset of them, its
// multinomial probability) — independent of the engine's recursion over the dice space; and whether
// one option dominates another (first-order stochastic dominance, strict somewhere): at least as
// likely to reach every value, whatever the bot's attitude to risk (DESIGN.md).
import type { DieValue } from '@yacht/engine';

/** Distinct values, ascending, with their probabilities. */
export interface Distribution {
  readonly values: readonly number[];
  readonly probs: readonly number[];
}

/** Values closer than this are one value; a probability below it is none (floating rounding). */
const EPS = 1e-9;

/**
 * The distribution of `reached(dice)` when the dice of `mask` (bit i — die i) are kept and the rest
 * rerolled; `faces` — every face a die can show, equally likely.
 */
export function rerolled(dice: readonly DieValue[], mask: number, faces: readonly DieValue[], reached: (dice: readonly DieValue[]) => number): Distribution {
  const kept = dice.filter((_, i) => (mask >> i) & 1);
  const k = dice.length - kept.length;
  const n = faces.length;
  const outcomes: [number, number][] = [];
  const counts = new Array<number>(n).fill(0);
  const total = n ** k;
  // every multiset of k faces: counts per face, non-decreasing by face index
  const walk = (from: number, left: number, drawn: DieValue[]): void => {
    if (left === 0) {
      outcomes.push([reached([...kept, ...drawn]), multinomial(k, counts) / total]);
      return;
    }
    for (let f = from; f < n; f++) {
      counts[f] = (counts[f] as number) + 1;
      walk(f, left - 1, [...drawn, faces[f] as DieValue]);
      counts[f] = (counts[f] as number) - 1;
    }
  };
  walk(0, k, []);
  return merged(outcomes);
}

/** Whether `a` dominates `b`: P(a ≥ x) ≥ P(b ≥ x) for every x, and > for some. */
export function dominates(a: Distribution, b: Distribution): boolean {
  const xs = [...new Set([...a.values, ...b.values])].sort((x, y) => x - y);
  let strict = false;
  for (const x of xs) {
    const pa = atLeast(a, x);
    const pb = atLeast(b, x);
    if (pa < pb - EPS) return false;
    if (pa > pb + EPS) strict = true;
  }
  return strict;
}

export interface Verdict {
  readonly dominated: boolean;
  /** The most any dominating option has over the chosen in the mean; 0 when none dominates. */
  readonly lost: number;
}

export function judge(options: readonly { readonly key: string; readonly dist: Distribution }[], chosen: string): Verdict {
  const mine = options.find((o) => o.key === chosen);
  if (!mine) throw new Error(`no option ${chosen}`);
  let lost = 0;
  let dominated = false;
  for (const o of options) {
    if (o.key === chosen || !dominates(o.dist, mine.dist)) continue;
    dominated = true;
    lost = Math.max(lost, mean(o.dist) - mean(mine.dist));
  }
  return { dominated, lost };
}

export function mean(d: Distribution): number {
  return d.values.reduce((s, v, i) => s + v * (d.probs[i] as number), 0);
}

function atLeast(d: Distribution, x: number): number {
  let p = 0;
  d.values.forEach((v, i) => {
    if (v >= x - EPS) p += d.probs[i] as number;
  });
  return p;
}

function merged(outcomes: [number, number][]): Distribution {
  outcomes.sort((a, b) => a[0] - b[0]);
  const values: number[] = [];
  const probs: number[] = [];
  for (const [v, p] of outcomes) {
    const last = values.length - 1;
    if (last >= 0 && Math.abs((values[last] as number) - v) <= EPS) probs[last] = (probs[last] as number) + p;
    else {
      values.push(v);
      probs.push(p);
    }
  }
  return { values, probs };
}

function multinomial(k: number, counts: readonly number[]): number {
  let r = factorial(k);
  for (const c of counts) r /= factorial(c);
  return r;
}

function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}
