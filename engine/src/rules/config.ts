// Entity (rule): a mode's boxes and every point value (GAME-DESIGN §6.2). Nothing else in the
// engine holds a point value: a rule reads it from here.
import { COLOR_BOXES, LOWER_BOXES, UPPER_BOXES, type BoxId } from './boxes';

export interface RulesConfig {
  /** The boxes of this mode, in scorecard order. */
  readonly boxes: readonly BoxId[];
  readonly points: {
    readonly fullHouse: number;
    readonly smallStraight: number;
    readonly largeStraight: number;
    readonly yacht: number;
    readonly flush: number;
    readonly colorFullHouse: number;
  };
  readonly upperBonus: { readonly threshold: number; readonly points: number };
  /** Points per Yacht bonus (§4.3). */
  readonly yachtBonus: number;
  /** Points per Color Yacht bonus (§5.1); null where the mode has none. */
  readonly colorYachtBonus: number | null;
}

const classicPoints = {
  fullHouse: 25,
  smallStraight: 30,
  largeStraight: 40,
  yacht: 50,
  flush: 35,
  colorFullHouse: 15,
} as const;

export const classicRules: RulesConfig = {
  boxes: [...UPPER_BOXES, ...LOWER_BOXES],
  points: classicPoints,
  upperBonus: { threshold: 63, points: 35 },
  yachtBonus: 100,
  colorYachtBonus: null,
};

export const colorRules: RulesConfig = {
  ...classicRules,
  boxes: [...UPPER_BOXES, ...LOWER_BOXES, ...COLOR_BOXES],
  colorYachtBonus: 100,
};
