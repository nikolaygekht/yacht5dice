// Entity (rule): the Rules screen's numbers (D-052) — an example for every box, five dice that fit
// it and the score the engine gives them; the turns, the bonuses and the free Joker's examples
// (D-053), scored by the engine on a card whose Yacht box holds 50. Every number
// is read from the rules config or scored by the engine, never written into the words (GAME-DESIGN
// §6.2); the words are the string table's.
import { Scorecard, scoreFor, type BoxId, type DieColor, type Face, type Roll, type RulesConfig } from '@yacht/engine';

export interface BoxExample {
  readonly box: BoxId;
  readonly roll: Roll;
  /** What the dice score in the box on an empty card — the engine's. */
  readonly score: number;
}

const COLOR: Record<string, DieColor> = { r: 0, g: 1, b: 2 };

function roll(faces: string, colors: string): Roll {
  return [...faces].map((f, i) => ({ face: Number(f) as Face, color: COLOR[colors[i] ?? 'r'] ?? 0 })) as unknown as Roll;
}

/** Five dice for each box: faces, then colors (r g b) — the colors show in Color only. */
const EXAMPLES: Record<BoxId, readonly [string, string]> = {
  aces: ['11341', 'rgbgr'],
  twos: ['22526', 'bgrrb'],
  threes: ['33316', 'grbrg'],
  fours: ['44244', 'rrgbb'],
  fives: ['55125', 'bgbrr'],
  sixes: ['66631', 'grrgb'],
  threeOfAKind: ['44426', 'rbgbr'],
  fourOfAKind: ['55553', 'grbbr'],
  fullHouse: ['33366', 'rgbgr'],
  smallStraight: ['12346', 'bgrbr'],
  largeStraight: ['23456', 'rgrbg'],
  yacht: ['66666', 'bgrrg'],
  chance: ['13456', 'grbgr'],
  redFlush: ['25163', 'rrrrr'],
  greenFlush: ['41526', 'ggggg'],
  blueFlush: ['63214', 'bbbbb'],
  colorFullHouse: ['15264', 'rrrbb'],
};

export function examples(rules: RulesConfig): BoxExample[] {
  const card = new Scorecard(rules);
  return rules.boxes.map((box) => {
    const [faces, colors] = EXAMPLES[box];
    const dice = roll(faces, colors);
    return { box, roll: dice, score: scoreFor(box, dice, card, rules) };
  });
}

/** The Joker's example: five 4s (D-052). */
export function jokerExample(): Roll {
  return roll('44444', 'ggggg');
}

export interface RulesNumbers {
  readonly turns: number;
  readonly upper: { readonly threshold: number; readonly points: number };
  readonly yacht: number;
  readonly yachtBonus: number;
  readonly colorYachtBonus: number | null;
  /** What the Joker's five 4s score in a few boxes, the Yacht box holding 50 — the engine's. */
  readonly joker: readonly { readonly box: BoxId; readonly score: number }[];
}

/** The boxes the Joker's example is shown in: an upper box above and below its face, the lower ones. */
const JOKER_BOXES: readonly BoxId[] = ['sixes', 'aces', 'fullHouse', 'largeStraight', 'chance', 'redFlush', 'colorFullHouse'];

export function rulesNumbers(rules: RulesConfig): RulesNumbers {
  const fours = jokerExample();
  const p = rules.points;
  const yachtFilled = new Scorecard(rules);
  yachtFilled.write('yacht', p.yacht);
  return {
    turns: rules.boxes.length,
    upper: { threshold: rules.upperBonus.threshold, points: rules.upperBonus.points },
    yacht: p.yacht,
    yachtBonus: rules.yachtBonus,
    colorYachtBonus: rules.colorYachtBonus,
    joker: JOKER_BOXES.filter((box) => rules.boxes.includes(box)).map((box) => ({ box, score: scoreFor(box, fours, yachtFilled, rules) })),
  };
}
