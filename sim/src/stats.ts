// Entity (rule): a profile's report from its solo matches (GAME-DESIGN §10.2) — how much it scores
// and how sure we are of it, how often it makes the upper bonus and Yachts, how many boxes it zeros,
// how much it uses the colour boxes, how long it thinks; a head-to-head between two profiles; and two
// profiles over the same seeds, match by match.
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
  /** Yachts a match: the Yacht box at its full points counts one, each Yacht bonus one more. */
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
    halfWidth: halfWidth(sigma, n),
    upperBonus: share((r) => (r.upperBonus > 0 ? 1 : 0), 1),
    yachtsPerMatch: share((r) => (r.scores[yacht] === rules.points.yacht ? 1 : 0) + r.yachtBonus / rules.yachtBonus, 1),
    zeroShare: share((r) => r.scores.filter((s) => s === 0).length, rules.boxes.length),
    // Classic: no colour boxes, 0 / 0 — NaN
    colourScored: share((r) => colour.filter((i) => (r.scores[i] as number) > 0).length, colour.length),
    decisionP50: rank(0.5),
    decisionP95: rank(0.95),
  };
}

export interface WinShare {
  readonly duels: number;
  /** How often A wins, a tie counting half. */
  readonly share: number;
  /** 1.96 × the sample σ of the duels' 1, ½, 0 / √duels. */
  readonly halfWidth: number;
  readonly meanA: number;
  readonly meanB: number;
}

/** Over duels between A (grands[0]) and B (grands[1]). */
export function winShare(duels: readonly { readonly grands: readonly [number, number] }[]): WinShare {
  const n = duels.length;
  const outcome = duels.map(({ grands: [a, b] }): number => (a > b ? 1 : a === b ? 0.5 : 0));
  const share = outcome.reduce((s, x) => s + x, 0) / n;
  const variance = outcome.reduce((s, x) => s + (x - share) * (x - share), 0) / (n - 1);
  return {
    duels: n,
    share,
    halfWidth: halfWidth(Math.sqrt(variance), n),
    meanA: duels.reduce((s, d) => s + d.grands[0], 0) / n,
    meanB: duels.reduce((s, d) => s + d.grands[1], 0) / n,
  };
}

export interface Paired {
  readonly n: number;
  /** The mean of a[i] − b[i]. */
  readonly mean: number;
  /** 1.96 × the sample σ of the differences / √n. */
  readonly halfWidth: number;
}

/** Two profiles over the same match seeds: their differences, match by match. */
export function paired(a: readonly number[], b: readonly number[]): Paired {
  const n = a.length;
  const d = a.map((x, i) => x - (b[i] as number));
  const mean = d.reduce((s, x) => s + x, 0) / n;
  const variance = d.reduce((s, x) => s + (x - mean) * (x - mean), 0) / (n - 1);
  return { n, mean, halfWidth: halfWidth(Math.sqrt(variance), n) };
}

/** The 95% half-width of a mean, 1.96 σ / √n; infinite below two observations, which have no sample σ (as `Tally`'s cells). */
function halfWidth(sigma: number, n: number): number {
  return n < 2 ? Number.POSITIVE_INFINITY : (1.96 * sigma) / Math.sqrt(n);
}

/**
 * The Wilson score interval of a share, k of n, at 95% (z = 1.96): unlike the normal one it stays
 * within 0…1 and is honest near 0 — where step 013's rate of dominated holds is measured.
 */
export function wilson(k: number, n: number): { readonly low: number; readonly high: number } {
  if (n === 0) return { low: 0, high: 1 };
  const z = 1.96;
  const p = k / n;
  const denom = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  return { low: Math.max(0, centre - half), high: Math.min(1, centre + half) };
}
