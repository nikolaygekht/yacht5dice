// Entity (rule): an opponent's profile (GAME-DESIGN §8.6) — character and strength as data. A base
// for both modes, and overrides per mode: the same character can be strong at home and weaker away.
// This step's parameters only; the randomness and standings parameters join with their steps.
import { COLOR_BOXES, type BoxId } from '../rules/boxes';
import type { RulesConfig } from '../rules/config';

export type Horizon = 0 | 1 | 2;
export type RulesMode = 'classic' | 'color';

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
}

export interface Profile {
  readonly id: string;
  readonly homeMode: RulesMode | null;
  readonly base: ProfileParams;
  readonly classic?: Partial<ProfileParams>;
  readonly color?: Partial<ProfileParams>;
}

export function modeOf(rules: RulesConfig): RulesMode {
  return rules.boxes.some((b) => COLOR_BOXES.includes(b as never)) ? 'color' : 'classic';
}

/** The profile's parameters for a match under `rules`: the base, with that mode's overrides. */
export function resolve(profile: Profile, rules: RulesConfig): ProfileParams {
  const override = profile[modeOf(rules)] ?? {};
  return { ...profile.base, ...override, boxW: { ...profile.base.boxW, ...override.boxW } };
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
  for (const [box, w] of Object.entries(params.boxW)) inRange(w, 0, Number.MAX_VALUE, `boxW.${box}`);
  if (params.stopValue !== null) inRange(params.stopValue, 0, Number.MAX_VALUE, 'stopValue');
  const order = params.tieBreak;
  if (order !== 'lowestReserve' && new Set(order).size !== order.length) {
    throw new RangeError(`tieBreak names a box twice: ${order.join(', ')}`);
  }
}
