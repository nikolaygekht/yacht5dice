// Entity (rule): the hold evaluation of GAME-DESIGN §8.4 — for each way to hold the dice, what the
// rolls left are worth: the mean μ and the spread σ of the value reached. With one roll left the value
// reached is E_0, the best box; with two, it is the mean of the hold the bot would choose next (by
// μ + λσ). "Hold all five" means "score now": E_0, σ = 0. Classic: dice are faces, colour plays no part.
import type { DieValue, Face, Roll } from '../dice/Die';
import { decode, outcomes } from './outcomes';

export interface HoldOption {
  /** Bit i set: die i is held. 31 — all five: score now. */
  readonly mask: number;
  readonly mu: number;
  readonly sigma: number;
}

/**
 * One option per distinct multiset held — the lowest mask stands for it — in mask order.
 * `e0` is the value of scoring a roll now; `risk` is λ, used for the choices inside the search.
 */
export function holdOptions(dice: Roll, rollsLeft: 1 | 2, e0: (roll: Roll) => number, risk: number): HoldOption[] {
  const search = new Search(e0, risk);
  const seen = new Set<number>();
  const options: HoldOption[] = [];
  for (let mask = 0; mask < 32; mask++) {
    let code = 0;
    let held = 0;
    dice.forEach((d, i) => {
      if ((mask >> i) & 1) {
        code += place(d.face);
        held++;
      }
    });
    if (seen.has(code)) continue;
    seen.add(code);
    options.push({ mask, ...search.option(code, 5 - held, rollsLeft) });
  }
  return options;
}

/** The code of one die showing `face` (outcomes.ts, `encode`): 6^(face − 1). */
function place(face: number): number {
  let p = 1;
  for (let f = 1; f < face; f++) p *= 6;
  return p;
}

/** Five dice from a multiset's code, faces ascending; colour plays no part in Classic. */
function rollOf(code: number): Roll {
  const dice: DieValue[] = [];
  decode(code).forEach((c, f) => {
    for (let i = 0; i < c; i++) dice.push({ face: (f + 1) as Face, color: 0 });
  });
  return dice as unknown as Roll;
}

/** Every sub-multiset of a multiset, with its size: the whole first ("hold all five"), then fewer and fewer. */
function subsets(code: number): { code: number; size: number }[] {
  let result = [{ code: 0, size: 0 }];
  let p = 1;
  for (const c of decode(code)) {
    const next: { code: number; size: number }[] = [];
    for (const prefix of result) {
      for (let h = c; h >= 0; h--) next.push({ code: prefix.code + h * p, size: prefix.size + h });
    }
    result = next;
    p *= 6;
  }
  return result;
}

/** One decision's search, with its caches: E_0 per multiset, and the value with one roll left. */
class Search {
  readonly #e0: (roll: Roll) => number;
  readonly #risk: number;
  readonly #scored = new Map<number, number>();
  readonly #oneLeft = new Map<number, number>();

  constructor(e0: (roll: Roll) => number, risk: number) {
    this.#e0 = e0;
    this.#risk = risk;
  }

  /** μ and σ of holding the multiset `held` and rerolling `k` dice with `rollsLeft` rolls to go; k = 0 is scoring now. */
  option(held: number, k: number, rollsLeft: number): { mu: number; sigma: number } {
    if (k === 0) return { mu: this.#scoreNow(held), sigma: 0 };
    const reached = outcomes(k).map((o) => ({ p: o.p, v: this.#value(held + o.code, rollsLeft - 1) }));
    const mu = reached.reduce((s, r) => s + r.p * r.v, 0);
    const variance = reached.reduce((s, r) => s + r.p * (r.v - mu) * (r.v - mu), 0);
    return { mu, sigma: Math.sqrt(variance) };
  }

  /** What five dice are worth with `rollsLeft` rolls to go: E_0, or the mean of the hold chosen by μ + λσ. */
  #value(dice: number, rollsLeft: number): number {
    if (rollsLeft === 0) return this.#scoreNow(dice);
    const cached = this.#oneLeft.get(dice);
    if (cached !== undefined) return cached;
    let best = { mu: 0, u: Number.NEGATIVE_INFINITY };
    for (const held of subsets(dice)) {
      const { mu, sigma } = this.option(held.code, 5 - held.size, rollsLeft);
      const u = mu + this.#risk * sigma;
      if (u > best.u) best = { mu, u };
    }
    this.#oneLeft.set(dice, best.mu);
    return best.mu;
  }

  #scoreNow(dice: number): number {
    let v = this.#scored.get(dice);
    if (v === undefined) {
      v = this.#e0(rollOf(dice));
      this.#scored.set(dice, v);
    }
    return v;
  }
}
