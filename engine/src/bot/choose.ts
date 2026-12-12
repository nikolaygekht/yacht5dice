// Entity (rule): layer 1 of the bots' randomness (GAME-DESIGN §8.8) — choosing among near-equals.
// The options come best first; the candidates are those within cutoffK × T of the best, weighted
// exp(ΔU / T) with our own exp (D-019), drawn from the bot's choice stream. T = 0, no stream, or one
// candidate: the best, no draw. Never an option beyond the cutoff.
import { weightedIndex } from '../random/draw';
import { exp } from '../random/exp';
import type { Rng } from '../random/rng';
import type { Choice } from './Decision';

/** A decision's option and its score U (μ + λσ for a hold, V for a box). */
export interface Option {
  readonly choice: Choice;
  readonly u: number;
}

/** `options` best first; `t` the temperature for this decision. The regret is U_best − U(chosen). */
export function choose(options: readonly Option[], t: number, cutoffK: number, rng?: Rng): { index: number; regret: number } {
  const best = (options[0] as Option).u;
  const floor = best - cutoffK * t;
  let candidates = 0;
  while (candidates < options.length && (options[candidates] as Option).u >= floor) candidates++;
  if (!rng || t === 0 || candidates === 1) return { index: 0, regret: 0 };
  const weights = options.slice(0, candidates).map((o) => exp((o.u - best) / t));
  const index = weightedIndex(weights, rng);
  return { index, regret: best - (options[index] as Option).u };
}

/**
 * A quirk's forced option, at `forcedAt` (−1: none), or layer 1's draw: forced, that option with its
 * regret from the best and no draw (§8.8: a quirk is taken, not drawn); otherwise `choose`.
 */
export function chooseOrForced(options: readonly Option[], forcedAt: number, t: number, cutoffK: number, rng?: Rng): { index: number; regret: number } {
  if (forcedAt < 0) return choose(options, t, cutoffK, rng);
  return { index: forcedAt, regret: (options[0] as Option).u - (options[forcedAt] as Option).u };
}
