// Entity (rule, seam): the precomputed tables the box value reads (GAME-DESIGN §8.3, §10.1) —
// what a box yields if left for later, and the chance of the upper bonus. The real ones come from
// the simulator (step 006); startingTables are the rough estimates the bot starts from.
import type { BoxId } from '../rules/boxes';
import type { RulesConfig } from '../rules/config';

export interface BotTables {
  /** Reserve[b][turnsLeft]: the points `box` yields on average if left open; 0 when turnsLeft = 1. */
  reserve(box: BoxId, turnsLeft: number): number;
  /** UpperTable: the chance of the upper bonus, given the open upper boxes (bit f − 1 for face f) and the upper total. */
  pBonus(openUpper: number, upperTotal: number): number;
}

/** The chance to make each fixed-value box in one turn, playing for it (§12; a Flush of one colour ≈ a third of any). */
const P_MAKE = {
  fullHouse: 0.35,
  smallStraight: 0.59,
  largeStraight: 0.25,
  yacht: 0.046,
  flush: 0.1,
  colorFullHouse: 0.3,
} as const;

/** 1 − (1 − p)^turns, by repeated multiplication — no Math.pow (BUILD-PLAN §3.2). */
function madeWithin(p: number, turns: number): number {
  let miss = 1;
  for (let i = 0; i < turns; i++) miss *= 1 - p;
  return 1 - miss;
}

const FACES = [1, 2, 3, 4, 5, 6] as const;

export function startingTables(rules: RulesConfig): BotTables {
  const { points } = rules;
  const fixed = (value: number, p: number) => (turnsAfter: number) => value * madeWithin(p, turnsAfter);
  /** Sum boxes: roughly what they score on average while there is a turn to play for them. */
  const sum = (average: number) => () => average;
  /** Every box's reserve, given the turns after this one. */
  const reserveOf: Record<BoxId, (turnsAfter: number) => number> = {
    aces: sum(2.11),
    twos: sum(4.22),
    threes: sum(6.33),
    fours: sum(8.44),
    fives: sum(10.55),
    sixes: sum(12.66),
    threeOfAKind: sum(15),
    fourOfAKind: sum(6),
    chance: sum(22),
    fullHouse: fixed(points.fullHouse, P_MAKE.fullHouse),
    smallStraight: fixed(points.smallStraight, P_MAKE.smallStraight),
    largeStraight: fixed(points.largeStraight, P_MAKE.largeStraight),
    yacht: fixed(points.yacht, P_MAKE.yacht),
    redFlush: fixed(points.flush, P_MAKE.flush),
    greenFlush: fixed(points.flush, P_MAKE.flush),
    blueFlush: fixed(points.flush, P_MAKE.flush),
    colorFullHouse: fixed(points.colorFullHouse, P_MAKE.colorFullHouse),
  };
  const threshold = rules.upperBonus.threshold;
  return {
    reserve: (box, turnsLeft) => (turnsLeft <= 1 ? 0 : reserveOf[box](turnsLeft - 1)),
    pBonus(openUpper, upperTotal) {
      if (upperTotal >= threshold) return 1;
      let best = upperTotal;
      let par = upperTotal;
      for (const f of FACES) {
        if (openUpper & (1 << (f - 1))) {
          best += 5 * f;
          par += 3 * f;
        }
      }
      if (best < threshold) return 0;
      return Math.min(1, Math.max(0, 0.5 + (par - threshold) / 20));
    },
  };
}
