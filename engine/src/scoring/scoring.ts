// Entity (rule): what a roll scores in a box, which boxes are legal, and what bonus a commit earns
// (GAME-DESIGN §4.3–4.4, §5.1, §6.1–6.3). Reads the card, never writes it; every point value comes
// from the rules config. The Joker is free (D-053): a second Yacht goes in any empty box, at full
// value — an upper box five of its face.
import type { Roll } from '../dice/Die';
import {
  faceCount,
  isColorFullHouse,
  isColorYacht,
  isFlush,
  isFullHouse,
  isYacht,
  longestRun,
  maxFaceCount,
  sum,
} from '../dice/combinations';
import { isUpperBox, UPPER_BOXES, type BoxId } from '../rules/boxes';
import type { RulesConfig } from '../rules/config';
import type { CardView } from '../result/CardView';

/** The bonuses one commit adds to the card: each 0 or 1. */
export interface Bonuses {
  readonly yacht: 0 | 1;
  readonly colorYacht: 0 | 1;
}

/** A Yacht rolled while the Yacht box is already filled, with 50 or 0 (§4.4). */
function isJoker(roll: Roll, card: CardView): boolean {
  return isYacht(roll) && card.score('yacht') !== null;
}

/** What `roll` scores in `box` (§6.2). Legality is `legalBoxes`'s question, not this one's. */
export function scoreFor(box: BoxId, roll: Roll, card: CardView, rules: RulesConfig): number {
  const joker = isJoker(roll, card);
  const p = rules.points;
  /** An upper box: the dice showing its face — under the Joker, five of them (D-053). */
  const upper = (face: 1 | 2 | 3 | 4 | 5 | 6): number => face * (joker ? 5 : faceCount(roll, face));
  switch (box) {
    case 'aces':
      return upper(1);
    case 'twos':
      return upper(2);
    case 'threes':
      return upper(3);
    case 'fours':
      return upper(4);
    case 'fives':
      return upper(5);
    case 'sixes':
      return upper(6);
    case 'threeOfAKind':
      return maxFaceCount(roll) >= 3 ? sum(roll) : 0;
    case 'fourOfAKind':
      return maxFaceCount(roll) >= 4 ? sum(roll) : 0;
    case 'fullHouse':
      return isFullHouse(roll) || joker ? p.fullHouse : 0;
    case 'smallStraight':
      return longestRun(roll) >= 4 || joker ? p.smallStraight : 0;
    case 'largeStraight':
      return longestRun(roll) === 5 || joker ? p.largeStraight : 0;
    case 'yacht':
      return isYacht(roll) ? p.yacht : 0;
    case 'chance':
      return sum(roll);
    case 'redFlush':
      return isFlush(roll, 0) || joker ? p.flush : 0;
    case 'greenFlush':
      return isFlush(roll, 1) || joker ? p.flush : 0;
    case 'blueFlush':
      return isFlush(roll, 2) || joker ? p.flush : 0;
    case 'colorFullHouse':
      return isColorFullHouse(roll) || joker ? p.colorFullHouse : 0;
  }
}

/** The most `box` can score (§8.7): an upper box five of its face; the sum boxes 30; the fixed ones their points. */
export function maxScoreFor(box: BoxId, rules: RulesConfig): number {
  const p = rules.points;
  if (isUpperBox(box)) return 5 * (UPPER_BOXES.indexOf(box) + 1);
  switch (box) {
    case 'threeOfAKind':
    case 'fourOfAKind':
    case 'chance':
      return 30;
    case 'fullHouse':
      return p.fullHouse;
    case 'smallStraight':
      return p.smallStraight;
    case 'largeStraight':
      return p.largeStraight;
    case 'yacht':
      return p.yacht;
    case 'colorFullHouse':
      return p.colorFullHouse;
    default:
      return p.flush;
  }
}

/** The boxes a roll may be scored in, in scorecard order: every empty one — the Joker forces none (§6.1, D-053). */
export function legalBoxes(_roll: Roll, card: CardView, rules: RulesConfig): BoxId[] {
  return rules.boxes.filter((box) => card.score(box) === null);
}

/** The bonuses committing `roll` into `box` earns, judged on the card before it is written (§6.3). */
export function bonusesFor(box: BoxId, roll: Roll, card: CardView, rules: RulesConfig): Bonuses {
  if (!isYacht(roll)) return { yacht: 0, colorYacht: 0 };
  const yachtHolds = (card.score('yacht') ?? 0) > 0;
  const colorYacht =
    rules.colorYachtBonus !== null && isColorYacht(roll) && (yachtHolds || box === 'yacht');
  return { yacht: yachtHolds ? 1 : 0, colorYacht: colorYacht ? 1 : 0 };
}
