// Entity (rule): the hold evaluation of GAME-DESIGN §8.4 — for each way to hold the dice, what the
// rolls left are worth: the mean μ and the spread σ of the value reached. With one roll left the value
// reached is E_0, the best box; with two, it is the mean of the hold the bot would choose next (by
// μ + λσ). "Hold all five" means "score now": E_0, σ = 0.
//
// Exact in both modes: the dice are independent, so rerolling k dice is rolling one, then k − 1. For
// a multiset K of kept dice, EV(K) = f(K) with five dice, otherwise the mean of EV(K + x) over the
// space's faces x; the same over f² gives the second moment, and σ² = EV2 − EV².
import type { Roll } from '../dice/Die';
import type { DiceSpace } from './diceSpace';

export interface HoldOption {
  /** Bit i set: die i is held. 31 — all five: score now. */
  readonly mask: number;
  /** The multiset held, as the dice space indexes it. */
  readonly held: number;
  readonly mu: number;
  readonly sigma: number;
}

/**
 * The value reached after a reroll, by five-dice index: with one roll left E_0 itself; with two, the
 * μ of the hold the bot would choose there by μ + λσ (`risk` is λ). `e0` is E_0 by multiset index.
 */
export function reachedValues(space: DiceSpace, rollsLeft: 1 | 2, e0: Float64Array, risk: number): Float64Array {
  return rollsLeft === 2 ? chosen(space, level(space, e0), risk) : e0;
}

/**
 * One option per distinct multiset held — the lowest mask stands for it — in mask order, each with
 * the μ and σ of the value it reaches (`reached`, from reachedValues); "hold all five" is E_0.
 */
export function holdOptions(space: DiceSpace, dice: Roll, reached: Float64Array, e0: Float64Array): HoldOption[] {
  const { ev, ev2 } = level(space, reached);
  const seen = new Set<number>();
  const options: HoldOption[] = [];
  for (let mask = 0; mask < 32; mask++) {
    const k = space.held(dice, mask);
    if (seen.has(k)) continue;
    seen.add(k);
    options.push(
      space.size(k) === 5
        ? { mask, held: k, mu: e0[k] as number, sigma: 0 }
        : { mask, held: k, mu: ev[k] as number, sigma: spread(ev[k] as number, ev2[k] as number) },
    );
  }
  return options;
}

interface Level {
  /** The mean of f reached from each kept multiset. */
  readonly ev: Float64Array;
  /** The mean of f². */
  readonly ev2: Float64Array;
}

/** EV and EV2 for every kept multiset: the five-dice ones are f itself, the rest a die at a time. */
function level(space: DiceSpace, f: Float64Array): Level {
  const ev = new Float64Array(space.count);
  const ev2 = new Float64Array(space.count);
  // indexes run by size, so every K + x comes after K
  for (let k = space.count - 1; k >= 0; k--) {
    if (space.size(k) === 5) {
      const v = f[k] as number;
      ev[k] = v;
      ev2[k] = v * v;
      continue;
    }
    let sum = 0;
    let sum2 = 0;
    for (let x = 0; x < space.symbols; x++) {
      const next = space.add(k, x);
      sum += ev[next] as number;
      sum2 += ev2[next] as number;
    }
    ev[k] = sum / space.symbols;
    ev2[k] = sum2 / space.symbols;
  }
  return { ev, ev2 };
}

/** For every five dice, the μ of the hold chosen there by μ + λσ — the first on a tie. */
function chosen(space: DiceSpace, { ev, ev2 }: Level, risk: number): Float64Array {
  const value = new Float64Array(space.count);
  for (const k of space.full) {
    let best = { mu: 0, u: Number.NEGATIVE_INFINITY };
    for (const held of space.subsets(k)) {
      const mu = ev[held] as number;
      const u = mu + risk * spread(mu, ev2[held] as number);
      if (u > best.u) best = { mu, u };
    }
    value[k] = best.mu;
  }
  return value;
}

/** σ from the mean and the second moment; never √ of a rounding error below 0. */
function spread(mean: number, second: number): number {
  return Math.sqrt(Math.max(0, second - mean * mean));
}
