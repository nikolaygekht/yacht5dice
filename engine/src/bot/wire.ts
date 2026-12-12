// Entity (rule): the bot's question and its answer as plain data, for a bot that decides apart from
// the page (a Web Worker, step 011). A view's cards are objects and its streams generators — neither
// survives postMessage — so a request carries the cards as their written scores and bonus counts,
// the rules by name, and the seeds of the bot's mood and decision. Parsed once, here, at the edge
// (DEV_APPROACH §3.4): decodeRequest turns the seeds into streams, so nothing past the decoder holds
// a number that is the match seed in another form (GAME-DESIGN §8.7, D-029); decodeDecision checks
// a reply, whole, against the request it answers.
import type { DieColor, Face, Roll } from '../dice/Die';
import type { RollNumber } from '../dice/DiceSource';
import { createRng, type Rng } from '../random/rng';
import { Scorecard } from '../result/Scorecard';
import type { CardView } from '../result/CardView';
import type { BoxId } from '../rules/boxes';
import { classicRules, colorRules, type RulesConfig } from '../rules/config';
import { RuleViolation } from '../rules/RuleViolation';
import { legalBoxes, maxScoreFor } from '../scoring/scoring';
import type { BotQuestion } from './BotTurnController';
import type { BotView } from './BotView';
import type { Action, Choice, Decision } from './Decision';
import type { Mood } from './mood';
import { modeOf, resolve, type Profile, type QuirkId, type RulesMode } from './profile';
import { roster } from './roster';
import { streamsFrom, type BotStreams, type DecisionSeeds } from './streams';

/** A card as plain data: its written boxes and its bonus counts. */
export interface CardData {
  readonly scores: readonly (readonly [BoxId, number])[];
  readonly yachtBonuses: number;
  readonly colorYachtBonuses: number;
}

/** What crosses to the bot: who decides, under which rules, with which seeds, seeing what. */
export interface BotRequest {
  readonly profile: string;
  readonly rules: RulesMode;
  readonly moodSeed: number;
  readonly seeds: DecisionSeeds;
  readonly view: {
    readonly dice: readonly { readonly face: number; readonly color: number }[];
    readonly rollsUsed: number;
    readonly turnsLeft: number;
    readonly card: CardData;
    readonly opponents: readonly CardData[];
  };
}

/** A request decoded: the bot's view and its streams; the seeds end here. */
export interface DecodedRequest {
  readonly profile: Profile;
  readonly rules: RulesConfig;
  readonly view: BotView;
  readonly mood: Rng;
  readonly streams: BotStreams;
}

/** Data that is not a request or a reply this wire knows. */
export class WireError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WireError';
  }
}

const RULES: Readonly<Record<RulesMode, RulesConfig>> = { classic: classicRules, color: colorRules };
const MAX_OPPONENTS = 3;
const MAX_ALTERNATIVES = 3;
const ALL_HELD = 31;

/** The question as plain data. It holds no match seed: a `BotQuestion` has none to give. */
export function encodeRequest(question: BotQuestion, profileId: string, moodSeed: number): BotRequest {
  const { view, seeds } = question;
  return {
    profile: profileId,
    rules: modeOf(view.rules),
    moodSeed,
    seeds: { choice: seeds.choice, quirk: seeds.quirk },
    view: {
      dice: view.dice.map(({ face, color }) => ({ face, color })),
      rollsUsed: view.rollsUsed,
      turnsLeft: view.turnsLeft,
      card: encodeCard(view.card),
      opponents: view.opponents.map(encodeCard),
    },
  };
}

function encodeCard(card: CardView): CardData {
  const scores: [BoxId, number][] = [];
  for (const box of card.rules.boxes) {
    const score = card.score(box);
    if (score !== null) scores.push([box, score]);
  }
  return { scores, yachtBonuses: card.yachtBonuses, colorYachtBonuses: card.colorYachtBonuses };
}

export function decodeRequest(data: unknown): DecodedRequest {
  const r = record(data, 'a request');
  const rules = RULES[oneOf(r.rules, ['classic', 'color'] as const, 'the rules')];
  const profile = roster.find((p) => p.id === r.profile);
  if (!profile) throw new WireError(`no profile "${String(r.profile)}"`);
  const seeds = record(r.seeds, 'the seeds');
  const v = record(r.view, 'the view');
  const card = decodeCard(v.card, rules);
  const turnsLeft = integer(v.turnsLeft, 1, rules.boxes.length, 'the turns left');
  if (turnsLeft !== rules.boxes.length - card.filled) throw new WireError(`${turnsLeft} turns left with ${card.filled} boxes written`);
  const view: BotView = {
    rules,
    dice: decodeDice(v.dice),
    rollsUsed: integer(v.rollsUsed, 1, 3, 'the rolls used') as RollNumber,
    card,
    turnsLeft,
    opponents: list(v.opponents, MAX_OPPONENTS, 'the opponents').map((c) => decodeCard(c, rules)),
  };
  return {
    profile,
    rules,
    view,
    mood: createRng(word(r.moodSeed, 'the mood seed')),
    streams: streamsFrom({ choice: word(seeds.choice, 'the choice seed'), quirk: word(seeds.quirk, 'the quirk seed') }),
  };
}

function decodeDice(data: unknown): Roll {
  if (!Array.isArray(data) || data.length !== 5) throw new WireError('five dice');
  return data.map((d) => {
    const die = record(d, 'a die');
    return { face: integer(die.face, 1, 6, 'a face') as Face, color: integer(die.color, 0, 2, 'a colour') as DieColor };
  }) as unknown as Roll;
}

function decodeCard(data: unknown, rules: RulesConfig): CardView {
  const c = record(data, 'a card');
  const card = new Scorecard(rules);
  if (!Array.isArray(c.scores) || c.scores.length > rules.boxes.length) throw new WireError('a card’s scores');
  // a bonus is earned on a turn that writes a box: no more of them than boxes written (step 019)
  const written = c.scores.length;
  const yachts = integer(c.yachtBonuses, 0, written, 'the Yacht bonuses');
  const colorYachts = integer(c.colorYachtBonuses, 0, rules.colorYachtBonus === null ? 0 : written, 'the Color Yacht bonuses');
  try {
    for (const entry of c.scores as unknown[]) {
      if (!Array.isArray(entry) || entry.length !== 2) throw new WireError('a written box');
      const b = box(entry[0], rules);
      card.write(b, integer(entry[1], 0, maxScoreFor(b, rules), 'a score'));
    }
    for (let i = 0; i < yachts; i++) card.addYachtBonus();
    for (let i = 0; i < colorYachts; i++) card.addColorYachtBonus();
  } catch (e) {
    if (e instanceof RuleViolation) throw new WireError(e.message);
    throw e;
  }
  return card;
}

/** The reply to `request`, checked whole: an action it allows, finite values, the profile's quirk. */
export function decodeDecision(data: unknown, request: BotRequest): Decision {
  const { profile, rules, view } = decodeRequest(request);
  const legal = legalBoxes(view.dice, view.card, rules);
  const d = record(data, 'a decision');
  /** An action the request allows — the chosen one and every alternative alike (step 019). */
  const allowed = (data: unknown): Action => {
    const action = decodeAction(data, rules);
    if (action.kind === 'score' && !legal.includes(action.box)) throw new WireError(`"${action.box}" cannot be written now`);
    if (action.kind === 'hold' && view.rollsUsed === 3) throw new WireError('no roll left to hold for');
    return action;
  };
  const action = allowed(d.action);
  const reason = record(d.reason, 'the reason');
  const randomness = record(d.randomness, 'the randomness');
  const quirks = resolve(profile, rules).quirks.map((q) => q.id);
  const quirk = randomness.quirk === undefined ? undefined : oneOf(randomness.quirk, quirks, 'the quirk');
  const regret = finite(randomness.regret, 'the regret');
  return {
    action,
    value: finite(d.value, 'the value'),
    alternatives: list(d.alternatives, MAX_ALTERNATIVES, 'the alternatives').map((a): Choice => {
      const alt = record(a, 'an alternative');
      return { action: allowed(alt.action), value: finite(alt.value, 'an alternative’s value') };
    }),
    reason: {
      targetBoxes: list(reason.targetBoxes, rules.boxes.length, 'the target boxes').map((b) => box(b, rules)),
      bonusEffect: finite(reason.bonusEffect, 'the bonus effect'),
      tableEffect: finite(reason.tableEffect, 'the table effect'),
    },
    randomness: quirk === undefined ? { regret } : { regret, quirk: quirk as QuirkId },
    mood: decodeMood(d.mood, rules),
  };
}

function decodeAction(data: unknown, rules: RulesConfig): Action {
  const a = record(data, 'an action');
  if (a.kind === 'hold') return { kind: 'hold', mask: integer(a.mask, 0, ALL_HELD - 1, 'a mask') };
  if (a.kind === 'score') return { kind: 'score', box: box(a.box, rules) };
  throw new WireError(`no action "${String(a.kind)}"`);
}

function decodeMood(data: unknown, rules: RulesConfig): Mood {
  const m = record(data, 'the mood');
  const boxW: Partial<Record<BoxId, number>> = {};
  for (const [b, shift] of Object.entries(record(m.boxW, 'the mood’s box weights'))) boxW[box(b, rules)] = finite(shift, 'a box weight’s shift');
  return { risk: finite(m.risk, 'the mood’s risk'), bonusW: finite(m.bonusW, 'the mood’s bonus weight'), boxW };
}

function record(data: unknown, what: string): Record<string, unknown> {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new WireError(`${what} is not a record`);
  return data as Record<string, unknown>;
}

function list(data: unknown, max: number, what: string): unknown[] {
  if (!Array.isArray(data) || data.length > max) throw new WireError(`${what}: a list of at most ${max}`);
  return data;
}

function integer(data: unknown, min: number, max: number, what: string): number {
  if (typeof data !== 'number' || !Number.isInteger(data) || data < min || data > max) throw new WireError(`${what}: ${String(data)}`);
  return data;
}

/** A 32-bit seed. */
function word(data: unknown, what: string): number {
  return integer(data, 0, 0xffff_ffff, what);
}

function finite(data: unknown, what: string): number {
  if (typeof data !== 'number' || !Number.isFinite(data)) throw new WireError(`${what}: ${String(data)}`);
  return data;
}

function oneOf<T extends string>(data: unknown, values: readonly T[], what: string): T {
  if (!values.includes(data as T)) throw new WireError(`${what}: ${String(data)}`);
  return data as T;
}

function box(data: unknown, rules: RulesConfig): BoxId {
  return oneOf(data, rules.boxes, 'a box');
}
