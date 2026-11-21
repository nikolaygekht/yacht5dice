// Entity (rule): an opponent's profile (GAME-DESIGN §8.6) — character and strength as data. A base
// for both modes, and overrides per mode: the same character can be strong at home and weaker away.
// This step's parameters only; the randomness and standings parameters join with their steps.
import { COLOR_BOXES, type BoxId } from '../rules/boxes';
import type { RulesConfig } from '../rules/config';

export type Horizon = 0 | 1 | 2;

/** §9.2's in-character mistakes; each one's trigger and effect live in quirks.ts. */
export const QUIRK_IDS = [
  'tema.colourful',
  'tema.chanceJustInCase',
  'zina.yachtFrivolous',
  'lekha.bigOrNothing',
  'lekha.luckySixes',
  'iris.colourOverNumbers',
  'fedor.missedFlush',
] as const;
export type QuirkId = (typeof QUIRK_IDS)[number];

/** A match's mood amplitudes (§8.8 layer 2). */
export interface MoodAmplitudes {
  /** 0…0.2: λ shifts by up to this much. */
  readonly risk: number;
  /** 0…0.15: each box weight × (1 ± this) at most. */
  readonly boxW: number;
  /** 0…0.3: bonusW shifts by up to this much. */
  readonly bonusW: number;
}
export type RulesMode = 'classic' | 'color';
const MODES: readonly RulesMode[] = ['classic', 'color'];

/** How strong a profile plays in a mode (D-020): basic, strong, or the top — the Magister. */
export type Tier = 'basic' | 'strong' | 'top';

/** §10.3: a strong or top bot never loses more than this to layer 1 in one decision. */
export const GROSS_REGRET = 10;

export interface ProfileParams {
  /** How many rolls ahead the bot sees (§8.5). */
  readonly horizon: Horizon;
  /** 0…1: how much it values a box's future (0 — greedy). */
  readonly reserveW: number;
  /** 0…1.5: how much it values the upper bonus. */
  readonly bonusW: number;
  /** −0.5…+0.5: λ in μ + λσ. */
  readonly risk: number;
  /** Style weight per box, 1 where not given. */
  readonly boxW: Partial<Record<BoxId, number>>;
  /** 0…1: multiplier on the value and reserve of the colour boxes. */
  readonly colorAwareness: number;
  /** 0…15 points: a bonus to "score now". */
  readonly impatience: number;
  /** Horizon 0: score when V(target) + impatience reaches it; null — only when every die contributes. */
  readonly stopValue: number | null;
  /** On equal values: boxes in this order first, the rest in scorecard order — or the lowest reserve first. */
  readonly tieBreak: readonly BoxId[] | 'lowestReserve';
  /** 0…1: how much the standings move its risk (§8.7). */
  readonly tableAwareness: number;
  /** risk…0.5: the most risk the standings can push it to (§8.7). */
  readonly riskMax: number;
  /** 0…5 points: T, how blurred the choice among near-equals is (§8.8 layer 1). */
  readonly temperature: number;
  /** > 0, at most 10: options worse than the best by more than cutoffK × T are never chosen. */
  readonly cutoffK: number;
  /** 0…1: T is multiplied by this in the last 3 turns. */
  readonly endgameT: number;
  readonly mood: MoodAmplitudes;
  /** §9.2's mistakes this character makes, each with its probability p (0…1) when it triggers. */
  readonly quirks: readonly { readonly id: QuirkId; readonly p: number }[];
}

export interface Profile {
  readonly id: string;
  readonly homeMode: RulesMode | null;
  readonly tier: Readonly<Record<RulesMode, Tier>>;
  readonly base: ProfileParams;
  readonly classic?: Partial<ProfileParams>;
  readonly color?: Partial<ProfileParams>;
}

export function modeOf(rules: RulesConfig): RulesMode {
  return rules.boxes.some((b) => COLOR_BOXES.includes(b as never)) ? 'color' : 'classic';
}

/** The profile's parameters for a match under `rules`: the base, with that mode's overrides. */
export function resolve(profile: Profile, rules: RulesConfig): ProfileParams {
  return paramsFor(profile, modeOf(rules));
}

function paramsFor(profile: Profile, mode: RulesMode): ProfileParams {
  const override = profile[mode] ?? {};
  return { ...profile.base, ...override, boxW: { ...profile.base.boxW, ...override.boxW } };
}

/**
 * Refuses a profile whose parameters in either mode are out of range — or that is strong or top
 * in a mode where it could make a gross error: layer 1 never chooses beyond cutoffK × T (§8.8),
 * so that is the most it can lose in a decision (§10.3).
 */
export function checkProfile(profile: Profile): void {
  for (const mode of MODES) {
    const params = paramsFor(profile, mode);
    checkParams(params);
    const cutoff = params.cutoffK * params.temperature;
    if (profile.tier[mode] !== 'basic' && cutoff > GROSS_REGRET) {
      throw new RangeError(`${profile.id} is ${profile.tier[mode]} in ${mode}: cutoffK × T is at most ${GROSS_REGRET}, not ${cutoff}`);
    }
  }
}

function inRange(value: number, min: number, max: number, name: string): void {
  if (!(value >= min && value <= max)) throw new RangeError(`${name} is in ${min} … ${max}, not ${value}`);
}

/** Refuses parameters outside their §8.6 ranges, with a RangeError naming the first. */
export function checkParams(params: ProfileParams): void {
  if (![0, 1, 2].includes(params.horizon)) throw new RangeError(`horizon is 0, 1 or 2, not ${params.horizon}`);
  inRange(params.reserveW, 0, 1, 'reserveW');
  inRange(params.bonusW, 0, 1.5, 'bonusW');
  inRange(params.risk, -0.5, 0.5, 'risk');
  inRange(params.colorAwareness, 0, 1, 'colorAwareness');
  inRange(params.impatience, 0, 15, 'impatience');
  inRange(params.tableAwareness, 0, 1, 'tableAwareness');
  inRange(params.riskMax, params.risk, 0.5, 'riskMax');
  inRange(params.temperature, 0, 5, 'temperature');
  if (!(params.cutoffK > 0 && params.cutoffK <= 10)) throw new RangeError(`cutoffK is in (0, 10], not ${params.cutoffK}`);
  inRange(params.endgameT, 0, 1, 'endgameT');
  inRange(params.mood.risk, 0, 0.2, 'mood.risk');
  inRange(params.mood.boxW, 0, 0.15, 'mood.boxW');
  inRange(params.mood.bonusW, 0, 0.3, 'mood.bonusW');
  const ids = params.quirks.map((q) => q.id);
  for (const q of params.quirks) {
    if (!QUIRK_IDS.includes(q.id)) throw new RangeError(`no quirk "${q.id}"`);
    inRange(q.p, 0, 1, `quirk ${q.id}`);
  }
  if (new Set(ids).size !== ids.length) throw new RangeError(`a quirk named twice: ${ids.join(', ')}`);
  for (const [box, w] of Object.entries(params.boxW)) inRange(w, 0, Number.MAX_VALUE, `boxW.${box}`);
  if (params.stopValue !== null) inRange(params.stopValue, 0, Number.MAX_VALUE, 'stopValue');
  const order = params.tieBreak;
  if (order !== 'lowestReserve' && new Set(order).size !== order.length) {
    throw new RangeError(`tieBreak names a box twice: ${order.join(', ')}`);
  }
}
