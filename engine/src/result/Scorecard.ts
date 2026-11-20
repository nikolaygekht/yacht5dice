// Entity (thing): one player's card — a score or empty for each box of the mode, and the Yacht and
// Color Yacht bonuses earned. It guards its own rules: a box is written once (GAME-DESIGN §2.2);
// only the boxes and bonuses of its mode exist. It knows no scoring rule: what to write comes from
// scoring.ts through ResultController.
import { isUpperBox, type BoxId } from '../rules/boxes';
import type { RulesConfig } from '../rules/config';
import { RuleViolation } from '../rules/RuleViolation';
import type { CardView } from './CardView';

/** §4.5, §5.2. Bonus fields are points, not counts. */
export interface Totals {
  readonly upper: number;
  readonly upperBonus: number;
  readonly upperTotal: number;
  readonly lower: number;
  readonly yachtBonus: number;
  readonly colorYachtBonus: number;
  readonly lowerTotal: number;
  readonly grand: number;
}

export class Scorecard implements CardView {
  readonly rules: RulesConfig;
  readonly #scores = new Map<BoxId, number>();
  #yachtBonuses = 0;
  #colorYachtBonuses = 0;

  constructor(rules: RulesConfig) {
    this.rules = rules;
  }

  /** The score written in `box`, or null while it is empty (or not in this mode). */
  score(box: BoxId): number | null {
    return this.#scores.get(box) ?? null;
  }

  write(box: BoxId, score: number): void {
    if (!this.rules.boxes.includes(box)) {
      throw new RuleViolation('boxNotInMode', `this mode has no box "${box}"`);
    }
    if (this.#scores.has(box)) {
      throw new RuleViolation('boxFilled', `"${box}" is already written`);
    }
    this.#scores.set(box, score);
  }

  /** The card as it is now, as a separate card: what follows on this one does not reach it. */
  copy(): Scorecard {
    const c = new Scorecard(this.rules);
    for (const [box, score] of this.#scores) c.#scores.set(box, score);
    c.#yachtBonuses = this.#yachtBonuses;
    c.#colorYachtBonuses = this.#colorYachtBonuses;
    return c;
  }

  addYachtBonus(): void {
    this.#yachtBonuses++;
  }

  addColorYachtBonus(): void {
    if (this.rules.colorYachtBonus === null) {
      throw new RuleViolation('boxNotInMode', 'this mode has no Color Yacht bonus');
    }
    this.#colorYachtBonuses++;
  }

  get yachtBonuses(): number {
    return this.#yachtBonuses;
  }

  get colorYachtBonuses(): number {
    return this.#colorYachtBonuses;
  }

  /** How many boxes are written. */
  get filled(): number {
    return this.#scores.size;
  }

  get isComplete(): boolean {
    return this.filled === this.rules.boxes.length;
  }

  get totals(): Totals {
    let upper = 0;
    let lower = 0;
    for (const [box, score] of this.#scores) {
      if (isUpperBox(box)) upper += score;
      else lower += score;
    }
    const { upperBonus: bonus, yachtBonus, colorYachtBonus } = this.rules;
    const upperBonus = upper >= bonus.threshold ? bonus.points : 0;
    const yacht = this.#yachtBonuses * yachtBonus;
    const colorYacht = this.#colorYachtBonuses * (colorYachtBonus ?? 0);
    const upperTotal = upper + upperBonus;
    const lowerTotal = lower + yacht + colorYacht;
    return {
      upper,
      upperBonus,
      upperTotal,
      lower,
      yachtBonus: yacht,
      colorYachtBonus: colorYacht,
      lowerTotal,
      grand: upperTotal + lowerTotal,
    };
  }
}
