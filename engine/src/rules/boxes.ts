// Entity (rule): the boxes of the scorecard and their sections (GAME-DESIGN §4, §5).
import type { Face } from '../dice/Die';

export const UPPER_BOXES = ['aces', 'twos', 'threes', 'fours', 'fives', 'sixes'] as const;
export const LOWER_BOXES = [
  'threeOfAKind',
  'fourOfAKind',
  'fullHouse',
  'smallStraight',
  'largeStraight',
  'yacht',
  'chance',
] as const;
/** Color mode's four boxes; they belong to the lower section (§5). */
export const COLOR_BOXES = ['redFlush', 'greenFlush', 'blueFlush', 'colorFullHouse'] as const;

export type UpperBox = (typeof UPPER_BOXES)[number];
export type LowerBox = (typeof LOWER_BOXES)[number];
export type ColorBox = (typeof COLOR_BOXES)[number];
export type BoxId = UpperBox | LowerBox | ColorBox;

const UPPER: ReadonlySet<BoxId> = new Set(UPPER_BOXES);

export function isUpperBox(box: BoxId): box is UpperBox {
  return UPPER.has(box);
}

/** The upper box that counts the given face: 1 → aces … 6 → sixes. */
export function upperBoxFor(face: Face): UpperBox {
  return UPPER_BOXES[face - 1];
}
