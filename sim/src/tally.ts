// Entity (thing): the running totals of a table run — per cell, how many observations, their sum and
// sum of squares — from which each cell's mean and 95% half-width follow (GAME-DESIGN §10.1). Matches
// are added one at a time, in the order the caller gives: the sums depend on that order, so a run
// adds them by match index.
import type { BoxId, RulesConfig } from '@yacht/engine';
import type { Observations } from './observe';

/** 1.96: the 95% two-sided normal quantile. */
const Z95 = 1.96;
const MASKS = 64;

export interface Cell {
  readonly count: number;
  readonly sum: number;
  readonly mean: number;
  /** 1.96 × the sample σ / √count; infinite below two observations. */
  readonly halfWidth: number;
}

export interface Targets {
  /** Points. */
  readonly reserve: number;
  /** A share. */
  readonly upper: number;
}

export class Tally {
  readonly #rules: RulesConfig;
  readonly #turns: number;
  readonly #threshold: number;
  #matches = 0;
  // Reserve: [box index][turnsLeft]; UpperTable: [mask][total]
  readonly #rCount: Float64Array;
  readonly #rSum: Float64Array;
  readonly #rSq: Float64Array;
  readonly #uCount: Float64Array;
  readonly #uSum: Float64Array;

  constructor(rules: RulesConfig) {
    this.#rules = rules;
    this.#turns = rules.boxes.length;
    this.#threshold = rules.upperBonus.threshold;
    const reserveCells = rules.boxes.length * (this.#turns + 1);
    this.#rCount = new Float64Array(reserveCells);
    this.#rSum = new Float64Array(reserveCells);
    this.#rSq = new Float64Array(reserveCells);
    this.#uCount = new Float64Array(MASKS * this.#threshold);
    this.#uSum = new Float64Array(MASKS * this.#threshold);
  }

  get matches(): number {
    return this.#matches;
  }

  add(o: Observations): void {
    this.#matches++;
    for (const { box, turnsLeft, points } of o.reserve) {
      const i = this.#reserveIndex(box, turnsLeft);
      this.#rCount[i]++;
      this.#rSum[i] += points;
      this.#rSq[i] += points * points;
    }
    for (const { openUpper, upperTotal, made } of o.upper) {
      const i = openUpper * this.#threshold + upperTotal;
      this.#uCount[i]++;
      if (made) this.#uSum[i]++;
    }
  }

  reserve(box: BoxId, turnsLeft: number): Cell {
    const i = this.#reserveIndex(box, turnsLeft);
    return cell(this.#rCount[i] as number, this.#rSum[i] as number, this.#rSq[i] as number);
  }

  /** The mean is the share of matches that made the bonus. */
  upper(openUpper: number, upperTotal: number): Cell {
    const i = openUpper * this.#threshold + upperTotal;
    const made = this.#uSum[i] as number;
    return cell(this.#uCount[i] as number, made, made); // 1s and 0s: the squares sum to the count of 1s
  }

  /** The cells seen in at least `share` of the matches whose half-width is over the target, named. */
  unmet(targets: Targets, share: number): string[] {
    const often = (c: Cell) => c.count >= share * this.#matches;
    const names: string[] = [];
    for (const box of this.#rules.boxes) {
      for (let n = 0; n <= this.#turns; n++) {
        const c = this.reserve(box, n);
        if (c.count > 0 && often(c) && c.halfWidth > targets.reserve) names.push(`Reserve[${box}][${n}]`);
      }
    }
    for (let mask = 0; mask < MASKS; mask++) {
      for (let total = 0; total < this.#threshold; total++) {
        const c = this.upper(mask, total);
        if (c.count > 0 && often(c) && c.halfWidth > targets.upper) names.push(`UpperTable[${mask}][${total}]`);
      }
    }
    return names;
  }

  #reserveIndex(box: BoxId, turnsLeft: number): number {
    return this.#rules.boxes.indexOf(box) * (this.#turns + 1) + turnsLeft;
  }
}

function cell(count: number, sum: number, squares: number): Cell {
  const mean = count > 0 ? sum / count : 0;
  if (count < 2) return { count, sum, mean, halfWidth: Number.POSITIVE_INFINITY };
  const variance = Math.max(0, (squares - count * mean * mean) / (count - 1));
  return { count, sum, mean, halfWidth: (Z95 * Math.sqrt(variance)) / Math.sqrt(count) };
}
