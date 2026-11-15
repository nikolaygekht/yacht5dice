// Entity (rule): a profile's report from its solo matches (GAME-DESIGN §10.2) — how much it scores
// and how sure we are of it, how often it makes the upper bonus and Yachts, how many boxes it zeros,
// how much it uses the colour boxes, how long it thinks; and a head-to-head between two profiles.
import { COLOR_BOXES, type BoxId, type RulesConfig } from '@yacht/engine';
import type { MatchResult } from './playMatch';

export interface ProfileStats {
  readonly matches: number;
  /** The grand total: mean, sample σ, and the 95% half-width of the mean. */
  readonly mean: number;
  readonly sigma: number;
  readonly halfWidth: number;
  /** The share of matches with the upper bonus. */
  readonly upperBonus: number;
  /** Yachts a match: the Yacht box at 50 counts one, each Yacht bonus one more. */
  readonly yachtsPerMatch: number;
  /** The share of boxes written 0. */
  readonly zeroShare: number;
  /** The share of colour boxes that scored (Color; NaN in Classic). */
  readonly colourScored: number;
  /** Decision time, nearest rank, in the clock's unit. */
  readonly decisionP50: number;
  readonly decisionP95: number;
}

export function profileStats(rules: RulesConfig, results: readonly MatchResult[]): ProfileStats {
  const n = results.length;
  const mean = results.reduce((s, r) => s + r.grand, 0) / n;
  const sigma = Math.sqrt(results.reduce((s, r) => s + (r.grand - mean) * (r.grand - mean), 0) / (n - 1));
  const yacht = rules.boxes.indexOf('yacht');
  const colour = rules.boxes.flatMap((box, i) => ((COLOR_BOXES as readonly BoxId[]).includes(box) ? [i] : []));
  const share = (count: (r: MatchResult) => number, per: number) => results.reduce((s, r) => s + count(r), 0) / (n * per);
  const times = results.flatMap((r) => r.decisionMs).sort((a, b) => a - b);
  const rank = (q: number) => times[Math.max(0, Math.ceil(q * times.length) - 1)] as number;
  return {
    matches: n,
    mean,
    sigma,
    halfWidth: (1.96 * sigma) / Math.sqrt(n),
    upperBonus: share((r) => (r.upperBonus > 0 ? 1 : 0), 1),
    yachtsPerMatch: share((r) => (r.scores[yacht] === 50 ? 1 : 0) + r.yachtBonus / 100, 1),
    zeroShare: share((r) => r.scores.filter((s) => s === 0).length, rules.boxes.length),
    // Classic: no colour boxes, 0 / 0 — NaN
    colourScored: share((r) => colour.filter((i) => (r.scores[i] as number) > 0).length, colour.length),
    decisionP50: rank(0.5),
    decisionP95: rank(0.95),
  };
}

/** The share of the indexes both played where `a` scored more than `b`, a tie counting half. */
export function headToHead(a: readonly MatchResult[], b: readonly MatchResult[]): number {
  const n = Math.min(a.length, b.length);
  let wins = 0;
  for (let i = 0; i < n; i++) {
    const x = (a[i] as MatchResult).grand;
    const y = (b[i] as MatchResult).grand;
    wins += x > y ? 1 : x === y ? 0.5 : 0;
  }
  return wins / n;
}
