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
import { chooseOrForced, type Option } from './choose';
import type { Action, Choice, Decision } from './Decision';
import { spaceFor, type DiceSpace } from './diceSpace';
import { targetBoxes } from './explain';
import { Judge, undominated, type Candidate } from './dominance';
import { holdOptions, reachedValues } from './expectation';
import { contributing } from './naiveHold';
import { checkParams, modeOf, resolve, type Profile, type ProfileParams, type QuirkId } from './profile';
import { drawMood, NO_MOOD, withMood, type Mood } from './mood';
import { triggered, type QuirkEffect } from './quirks';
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

  /**
   * One decision, in its order: the close-out; layer 3's quirk; the last roll; the risk the standings
   * give; then horizon 0's target or the look-ahead's options, and the one choice among them.
   * `fired`: a quirk that already changed `params` for this decision (no second one).
   */
  #decide(view: BotView, streams: BotStreams | undefined, params: ProfileParams, fired?: QuirkId): Decision {
    const ctx: ValueContext = { card: view.card, turnsLeft: view.turnsLeft, params, tables: this.tables };
    // A view exists only during a turn, and then the card has an empty box: there is at least one.
    const boxes = this.#rankBoxes(view.dice, ctx);
    // layer 1 (§8.8): T, and × endgameT in the last 3 turns
    const t = params.temperature * (view.turnsLeft <= ENDGAME ? params.endgameT : 1);
    const settled: Turn = { view, ctx, params, boxes, t, streams, quirk: fired, forced: null, risk: params.risk };
    const rollsLeft = 3 - view.rollsUsed;

    const win = rollsLeft > 0 ? this.#closeOut(view, params, boxes) : undefined;
    if (win) return this.#explain(settled, scoreOf(win), [], 0, NONE);

    let turn = settled;
    if (!fired && streams) {
      const drawn = this.#drawQuirk(view, streams.quirk, params, ctx);
      if (drawn?.effect.kind === 'params') return this.#decide(view, streams, { ...params, ...drawn.effect.params }, drawn.id);
      if (drawn) {
        const { effect } = drawn;
        const forced: Action = effect.kind === 'hold' ? { kind: 'hold', mask: effect.mask } : { kind: 'score', box: effect.box };
        turn = { ...turn, quirk: drawn.id, forced };
      }
    }

    if (rollsLeft === 0) return this.#pick(turn, scoreOptions(boxes, 0), NONE);

    turn = { ...turn, risk: this.#risk(view, params) };
    if (params.horizon === 0) return this.#horizonZero(turn);
    return this.#lookAhead(turn, rollsLeft);
  }

  /** The close-out (§8.7): on the last turn, a box that wins outright now — no reroll, no randomness, no quirk. */
  #closeOut(view: BotView, params: ProfileParams, boxes: readonly Ranked[]): Ranked | undefined {
    if (params.tableAwareness <= 0 || view.turnsLeft !== 1) return undefined;
    const winners = winningBoxes(view);
    return boxes.find((r) => winners.includes(r.box));
  }

  /** Layer 3 (§8.8, §9.2): the first quirk that triggers and whose draw falls below its p — a draw only for one that triggers. */
  #drawQuirk(view: BotView, stream: Rng, params: ProfileParams, ctx: ValueContext): { readonly id: QuirkId; readonly effect: QuirkEffect } | null {
    for (const q of params.quirks) {
      const effect = triggered(q.id, view, (box) => boxValue(box, view.dice, ctx));
      if (effect && uniform(stream) < q.p) return { id: q.id, effect };
    }
    return null;
  }

  /** λ after the standings (§8.7), for a bot that reads them; with no opponent they change nothing. */
  #risk(view: BotView, params: ProfileParams): number {
    if (params.tableAwareness <= 0) return params.risk;
    return view.turnsLeft === 1 && lossCertain(view)
      ? params.riskMax // playing for a miracle
      : effectiveRisk(params, deficit(view, this.tables));
  }

  /** Horizon 0: the target box is the choice (§8.8, D-019) — or the quirk's; then its contributing dice (§8.5). */
  #horizonZero(turn: Turn): Decision {
    const { view, boxes, params, forced } = turn;
    const best = boxes[0] as Ranked;
    if (forced?.kind === 'hold') return this.#explain(turn, { action: forced, value: best.value }, [], 0, () => [best.box]);
    const options = scoreOptions(boxes, 0);
    const { index, regret } = chooseOrForced(options, this.#forcedAt(turn, options), turn.t, params.cutoffK, turn.streams?.choice);
    const target = boxes[index] as Ranked;
    const mask = contributing(target.box, view.dice);
    const stop = forced !== null || (params.stopValue !== null && target.value + params.impatience >= params.stopValue);
    if (mask === ALL_HELD || stop) {
      return this.#explain(turn, scoreOf(target), boxes.filter((r) => r !== target).slice(0, ALTERNATIVES).map(scoreOf), regret, NONE);
    }
    return this.#explain(turn, { action: { kind: 'hold', mask }, value: target.value }, [], regret, () => [target.box]);
  }

  /**
   * Horizons 1 and 2 (§8.3–8.5): every hold by μ + λσ and every legal box "score now" (+ impatience);
   * on equal U the stable sort keeps the boxes first, by V, then the holds in mask order; then no
   * dominated option may be chosen, by the criterion or by layer 1 (D-037, D-038) — a quirk's excepted.
   */
  #lookAhead(turn: Turn, rollsLeft: number): Decision {
    const { view, ctx, params, risk, forced } = turn;
    const space = this.#space;
    const { e0, best } = scoreNow(space, view.card, this.rules, (box, roll) => boxValue(box, roll, ctx));
    const reached = reachedValues(space, params.horizon === 2 && rollsLeft === 2 ? 2 : 1, e0, risk);
    const holds: Weighed[] = holdOptions(space, view.dice, reached, e0)
      .filter((o) => o.mask !== ALL_HELD)
      .map((o) => {
        const u = o.mu + risk * o.sigma;
        return { choice: { action: { kind: 'hold', mask: o.mask }, value: u }, u, mu: o.mu, prospect: { kind: 'hold', held: o.held } };
      });
    const scores: Weighed[] = scoreOptions(turn.boxes, params.impatience).map((o) => ({ ...o, mu: o.u, prospect: { kind: 'certain', value: o.u } }));
    const sorted = [...scores, ...holds].sort((a, b) => b.u - a.u);
    const judge = new Judge(space, reached);
    const choosable = undominated(sorted, params.cutoffK * turn.t, judge, (c) => forced !== null && this.#same(view, c.choice.action, forced));
    return this.#pick(turn, choosable, (mask) => targetBoxes(space, view.dice, mask, best));
  }

  /** The one choice among `options`, best first: the quirk's if it forces one, else layer 1's draw; with the next three beside it. */
  #pick(turn: Turn, options: readonly Option[], aims: (mask: number) => BoxId[]): Decision {
    const { index, regret } = chooseOrForced(options, this.#forcedAt(turn, options), turn.t, turn.params.cutoffK, turn.streams?.choice);
    const others = options.filter((_, i) => i !== index).slice(0, ALTERNATIVES);
    return this.#explain(turn, (options[index] as Option).choice, others.map((o) => o.choice), regret, aims);
  }

  /** Where the quirk's forced action is among `options`; −1 without one. */
  #forcedAt(turn: Turn, options: readonly Option[]): number {
    const { forced } = turn;
    return forced ? options.findIndex((o) => this.#same(turn.view, o.choice.action, forced)) : -1;
  }

  /** The same action on these dice: the same box, or holds that keep the same dice. */
  #same(view: BotView, a: Action, b: Action): boolean {
    return a.kind === 'score'
      ? b.kind === 'score' && a.box === b.box
      : b.kind === 'hold' && this.#space.held(view.dice, a.mask) === this.#space.held(view.dice, b.mask);
  }

  /** §8.9: the decision with why. `aims` — what a hold aims at. */
  #explain(turn: Turn, choice: Choice, alternatives: readonly Choice[], regret: number, aims: (mask: number) => BoxId[]): Decision {
    const { action } = choice;
    return {
      ...choice,
      alternatives,
      reason: {
        targetBoxes: action.kind === 'score' ? [action.box] : aims(action.mask),
        bonusEffect: action.kind === 'score' ? bonusEffectOf(action.box, turn.view.dice, turn.ctx) : 0,
        tableEffect: turn.risk - turn.params.risk,
      },
      randomness: turn.quirk ? { regret, quirk: turn.quirk } : { regret },
      mood: this.mood,
    };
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

/** What one decision has settled by each of its steps, for the ones after. */
interface Turn {
  readonly view: BotView;
  readonly ctx: ValueContext;
  readonly params: ProfileParams;
  /** The legal boxes, best first. */
  readonly boxes: readonly Ranked[];
  /** Layer 1's temperature for this decision. */
  readonly t: number;
  readonly streams: BotStreams | undefined;
  /** The quirk that fired, and the action it forces (none for one that changed the parameters). */
  readonly quirk: QuirkId | undefined;
  readonly forced: Action | null;
  /** λ after the standings. */
  readonly risk: number;
}

const NONE = (): BoxId[] => [];
const scoreOf = (r: Ranked): Choice => ({ action: { kind: 'score', box: r.box }, value: r.value });
/** Every legal box as an option to score now, its U its value plus `bonus`. */
const scoreOptions = (boxes: readonly Ranked[], bonus: number): Option[] =>
  boxes.map((r) => ({ choice: { action: { kind: 'score', box: r.box }, value: r.value + bonus }, u: r.value + bonus }));
