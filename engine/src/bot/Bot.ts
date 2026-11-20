// Entity (thing): one opponent in a match — its profile resolved for the rules, and the tables it
// reads. Its question is decide(view): what to do with the dice on the table, by the one evaluation
// model of GAME-DESIGN §8.3–8.5, in Classic and Color alike: the mode only chooses the dice space
// (6 faces or 18); and reads the standings (§8.7) as far as its tableAwareness and riskMax let it.
// It guards its parameters (§8.6).
import type { Roll } from '../dice/Die';
import type { BoxId } from '../rules/boxes';
import type { RulesConfig } from '../rules/config';
import { legalBoxes } from '../scoring/scoring';
import type { BotView } from './BotView';
import type { Choice, Decision } from './Decision';
import { spaceFor, type DiceSpace } from './diceSpace';
import { holdOptions } from './expectation';
import { contributing } from './naiveHold';
import { checkParams, modeOf, resolve, type Profile, type ProfileParams } from './profile';
import { scoreNow } from './scoreNow';
import { deficit, effectiveRisk, lossCertain, winningBoxes } from './standings';
import type { BotTables } from './tables';
import { boxValue, type ValueContext } from './value';

const ALL_HELD = 31;
const ALTERNATIVES = 3;

export class Bot {
  readonly id: string;
  readonly rules: RulesConfig;
  readonly params: ProfileParams;
  readonly tables: BotTables;
  readonly #space: DiceSpace;

  constructor(profile: Profile, rules: RulesConfig, tables: BotTables) {
    const params = resolve(profile, rules);
    checkParams(params);
    this.id = profile.id;
    this.rules = rules;
    this.params = params;
    this.tables = tables;
    this.#space = spaceFor(modeOf(rules));
  }

  decide(view: BotView): Decision {
    if (view.rules !== this.rules) throw new RangeError(`bot "${this.id}" plays other rules than this view's`);
    const ctx: ValueContext = { card: view.card, turnsLeft: view.turnsLeft, params: this.params, tables: this.tables };
    const boxes = this.#rankBoxes(view.dice, ctx);
    // A view exists only during a turn, and then the card has an empty box: there is a best one.
    const best = boxes[0] as Ranked;
    const score = (r: Ranked): Choice => ({ action: { kind: 'score', box: r.box }, value: r.value });
    const scoreBest: Decision = { ...score(best), alternatives: boxes.slice(1, 1 + ALTERNATIVES).map(score) };
    const rollsLeft = 3 - view.rollsUsed;
    if (rollsLeft === 0) return scoreBest;

    // the standings (§8.7), for a bot that reads them; with no opponent they change nothing
    let risk = this.params.risk;
    if (this.params.tableAwareness > 0) {
      if (view.turnsLeft === 1) {
        const winners = winningBoxes(view);
        // of the boxes that win outright, the best by V — no reroll; on the last turn one box is
        // open, so there is no other to offer
        const win = boxes.find((r) => winners.includes(r.box));
        if (win) return { ...score(win), alternatives: [] };
      }
      risk =
        view.turnsLeft === 1 && lossCertain(view)
          ? this.params.riskMax // playing for a miracle
          : effectiveRisk(this.params, deficit(view, this.tables));
    }

    const { horizon, impatience, stopValue } = this.params;
    if (horizon === 0) {
      const mask = contributing(best.box, view.dice);
      const stop = stopValue !== null && best.value + impatience >= stopValue;
      if (mask === ALL_HELD || stop) return scoreBest;
      return { action: { kind: 'hold', mask }, value: best.value, alternatives: [] };
    }

    const space = this.#space;
    const e0 = scoreNow(space, view.card, this.rules, (box, roll) => boxValue(box, roll, ctx));
    const valued = holdOptions(space, view.dice, horizon === 2 && rollsLeft === 2 ? 2 : 1, e0, risk).map((o) => ({
      mask: o.mask,
      u: o.mask === ALL_HELD ? o.mu + impatience : o.mu + risk * o.sigma,
    }));
    // "score now" first, then the holds in mask order (holdOptions' order): on equal value the stable
    // sort keeps the earlier one
    const options = [...valued.filter((o) => o.mask === ALL_HELD), ...valued.filter((o) => o.mask !== ALL_HELD)].sort(
      (a, b) => b.u - a.u,
    );
    const choices: Choice[] = options.map((o) =>
      o.mask === ALL_HELD ? { ...score(best), value: o.u } : { action: { kind: 'hold', mask: o.mask }, value: o.u },
    );
    // "hold all five" is always an option, so there is a first
    return { ...(choices[0] as Choice), alternatives: choices.slice(1, 1 + ALTERNATIVES) };
  }

  /**
   * The legal boxes for `dice`, by value, best first; equal values by the profile's tie-break, and
   * otherwise in scorecard order — the order legalBoxes gives, which the stable sort keeps.
   */
  #rankBoxes(dice: Roll, ctx: ValueContext): Ranked[] {
    const { tieBreak } = this.params;
    const order = (box: BoxId): number => {
      if (tieBreak === 'lowestReserve') return this.tables.reserve(box, ctx.turnsLeft);
      const i = tieBreak.indexOf(box);
      return i >= 0 ? i - tieBreak.length : 0;
    };
    return legalBoxes(dice, ctx.card, this.rules)
      .map((box) => ({ box, value: boxValue(box, dice, ctx) }))
      .sort((a, b) => b.value - a.value || order(a.box) - order(b.box));
  }
}

/** A legal box and its value V. */
interface Ranked {
  readonly box: BoxId;
  readonly value: number;
}
