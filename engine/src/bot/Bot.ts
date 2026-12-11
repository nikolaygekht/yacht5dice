// Entity (thing): one opponent in a match — its profile resolved for the rules, and the tables it
// reads. Its question is decide(view): what to do with the dice on the table, by the one evaluation
// model of GAME-DESIGN §8.3–8.5, in Classic and Color alike: the mode only chooses the dice space
// (6 faces or 18); and reads the standings (§8.7) as far as its tableAwareness and riskMax let it.
// It guards its parameters (§8.6).
import type { Roll } from '../dice/Die';
import { uniform } from '../random/draw';
import type { Rng } from '../random/rng';
import type { BoxId } from '../rules/boxes';
import type { RulesConfig } from '../rules/config';
import { legalBoxes } from '../scoring/scoring';
import type { BotView } from './BotView';
import { choose, type Option } from './choose';
import type { Action, Choice, Decision } from './Decision';
import { spaceFor, type DiceSpace } from './diceSpace';
import { targetBoxes } from './explain';
import { Judge, undominated, type Candidate } from './dominance';
import { holdOptions, reachedValues } from './expectation';
import { contributing } from './naiveHold';
import { checkParams, modeOf, resolve, type Profile, type ProfileParams, type QuirkId } from './profile';
import { drawMood, NO_MOOD, withMood, type Mood } from './mood';
import { triggered } from './quirks';
import { scoreNow } from './scoreNow';
import type { BotStreams } from './streams';
import { deficit, effectiveRisk, lossCertain, winningBoxes } from './standings';
import type { BotTables } from './tables';
import { bonusEffectOf, boxValue, type ValueContext } from './value';

const ALL_HELD = 31;
const ALTERNATIVES = 3;
/** The last turns in which T is multiplied by endgameT (§8.8). */
const ENDGAME = 3;

export class Bot {
  readonly id: string;
  readonly rules: RulesConfig;
  readonly params: ProfileParams;
  readonly tables: BotTables;
  readonly #space: DiceSpace;
  /** This match's mood (§8.8 layer 2); none without a mood stream. */
  readonly mood: Mood;

  /** One bot for one seat of one match; `moodStream` (from `moodStream(seed, seat)`) sets its mood. */
  constructor(profile: Profile, rules: RulesConfig, tables: BotTables, moodStream?: Rng) {
    const params = resolve(profile, rules);
    checkParams(params);
    this.id = profile.id;
    this.rules = rules;
    this.mood = moodStream ? drawMood(params, rules, moodStream) : NO_MOOD;
    this.params = withMood(params, this.mood);
    this.tables = tables;
    this.#space = spaceFor(modeOf(rules));
  }

  /** Without `streams`, the deterministic best (no randomness); the controller always passes them. */
  decide(view: BotView, streams?: BotStreams): Decision {
    if (view.rules !== this.rules) throw new RangeError(`bot "${this.id}" plays other rules than this view's`);
    return this.#decide(view, streams, this.params);
  }

  /** `fired`: a quirk that already changed `params` for this decision (no second one). */
  #decide(view: BotView, streams: BotStreams | undefined, params: ProfileParams, fired?: QuirkId): Decision {
    const ctx: ValueContext = { card: view.card, turnsLeft: view.turnsLeft, params, tables: this.tables };
    // A view exists only during a turn, and then the card has an empty box: there is at least one.
    const boxes = this.#rankBoxes(view.dice, ctx);
    const score = (r: Ranked): Choice => ({ action: { kind: 'score', box: r.box }, value: r.value });
    const scoring = (bonus: number): Option[] =>
      boxes.map((r) => ({ choice: { action: { kind: 'score', box: r.box }, value: r.value + bonus }, u: r.value + bonus }));
    // layer 1 (§8.8): T, and × endgameT in the last 3 turns
    const t = params.temperature * (view.turnsLeft <= ENDGAME ? params.endgameT : 1);
    const same = (a: Action, b: Action) =>
      a.kind === 'score'
        ? b.kind === 'score' && a.box === b.box
        : b.kind === 'hold' && this.#space.held(view.dice, a.mask) === this.#space.held(view.dice, b.mask);
    let quirk = fired;
    let forced: Action | null = null;
    let risk = params.risk;
    /** §8.9: the decision with why. `aims` — what a hold aims at. */
    const explained = (choice: Choice, alternatives: readonly Choice[], regret: number, aims: (mask: number) => BoxId[]): Decision => {
      const { action } = choice;
      return {
        ...choice,
        alternatives,
        reason: {
          targetBoxes: action.kind === 'score' ? [action.box] : aims(action.mask),
          bonusEffect: action.kind === 'score' ? bonusEffectOf(action.box, view.dice, ctx) : 0,
          tableEffect: risk - params.risk,
        },
        randomness: quirk ? { regret, quirk } : { regret },
        mood: this.mood,
      };
    };
    const pick = (options: readonly Option[], aims: (mask: number) => BoxId[]): Decision => {
      const at = forced ? options.findIndex((o) => same(o.choice.action, forced as Action)) : -1;
      const { index, regret } =
        at >= 0 ? { index: at, regret: (options[0] as Option).u - (options[at] as Option).u } : choose(options, t, params.cutoffK, streams?.choice);
      const others = options.filter((_, i) => i !== index).slice(0, ALTERNATIVES);
      return explained((options[index] as Option).choice, others.map((o) => o.choice), regret, aims);
    };
    const none = (): BoxId[] => [];

    const rollsLeft = 3 - view.rollsUsed;
    // the close-out (§8.7): a box that wins outright now — no reroll, no randomness, no quirk; on the
    // last turn one box is open, so there is no other to offer
    if (rollsLeft > 0 && params.tableAwareness > 0 && view.turnsLeft === 1) {
      const winners = winningBoxes(view);
      const win = boxes.find((r) => winners.includes(r.box));
      if (win) return explained(score(win), [], 0, none);
    }

    // layer 3 (§8.8, §9.2): the first quirk that triggers and whose draw falls below its p
    if (!fired && streams) {
      for (const q of params.quirks) {
        const effect = triggered(q.id, view, (box) => boxValue(box, view.dice, ctx));
        if (!effect || uniform(streams.quirk) >= q.p) continue;
        if (effect.kind === 'params') return this.#decide(view, streams, { ...params, ...effect.params }, q.id);
        quirk = q.id;
        forced = effect.kind === 'hold' ? { kind: 'hold', mask: effect.mask } : { kind: 'score', box: effect.box };
        break;
      }
    }

    if (rollsLeft === 0) return pick(scoring(0), none);

    // the standings (§8.7), for a bot that reads them; with no opponent they change nothing
    if (params.tableAwareness > 0) {
      risk =
        view.turnsLeft === 1 && lossCertain(view)
          ? params.riskMax // playing for a miracle
          : effectiveRisk(params, deficit(view, this.tables));
    }

    const { horizon, impatience, stopValue } = params;
    if (horizon === 0) {
      const best = boxes[0] as Ranked;
      if (forced?.kind === 'hold') return explained({ action: forced, value: best.value }, [], 0, () => [best.box]);
      // the target box is the choice (§8.8, D-019) — or the quirk's box; then its contributing dice (§8.5)
      const at = forced ? boxes.findIndex((r) => same(score(r).action, forced as Action)) : -1;
      const { index, regret } = at >= 0 ? { index: at, regret: best.value - (boxes[at] as Ranked).value } : choose(scoring(0), t, params.cutoffK, streams?.choice);
      const target = boxes[index] as Ranked;
      const mask = contributing(target.box, view.dice);
      const stop = forced !== null || (stopValue !== null && target.value + impatience >= stopValue);
      if (mask === ALL_HELD || stop) {
        return explained(score(target), boxes.filter((r) => r !== target).slice(0, ALTERNATIVES).map(score), regret, none);
      }
      return explained({ action: { kind: 'hold', mask }, value: target.value }, [], regret, () => [target.box]);
    }

    const space = this.#space;
    const { e0, best } = scoreNow(space, view.card, this.rules, (box, roll) => boxValue(box, roll, ctx));
    const reached = reachedValues(space, horizon === 2 && rollsLeft === 2 ? 2 : 1, e0, risk);
    const holds: Weighed[] = holdOptions(space, view.dice, reached, e0)
      .filter((o) => o.mask !== ALL_HELD)
      .map((o) => {
        const u = o.mu + risk * o.sigma;
        return { choice: { action: { kind: 'hold', mask: o.mask }, value: u }, u, mu: o.mu, prospect: { kind: 'hold', held: o.held } };
      });
    const scores: Weighed[] = scoring(impatience).map((o) => ({ ...o, mu: o.u, prospect: { kind: 'certain', value: o.u } }));
    // every legal box "score now" (+ impatience) beside the holds; on equal U the stable sort keeps
    // the boxes first, by V, then the holds in mask order; then no dominated option may be chosen,
    // by the criterion or by layer 1 (D-037, D-038) — a quirk's excepted
    const sorted = [...scores, ...holds].sort((a, b) => b.u - a.u);
    const judge = new Judge(space, reached);
    const choosable = undominated(sorted, params.cutoffK * t, judge, (c) => forced !== null && same(c.choice.action, forced));
    return pick(choosable, (mask) => targetBoxes(space, view.dice, mask, best));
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

/** An option weighed for dominance (D-037). */
type Weighed = Option & Candidate;
