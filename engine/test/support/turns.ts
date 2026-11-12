// Test support: whole cards worked out by hand, turn by turn — the dice each turn brings, what is
// held, where it is scored. Step 002's two matches; the arithmetic is beside each turn.
import type { DieIndex } from '../../src/dice/DiceSet';
import type { BoxId } from '../../src/rules/boxes';
import type { RulesConfig } from '../../src/rules/config';

export interface Turn {
  /** All the dice the turn's rolls bring, in order: five, then one per die not held. */
  readonly dice: string;
  /** Dice to hold after roll 1, after roll 2. */
  readonly holds?: readonly (readonly DieIndex[])[];
  readonly box: BoxId;
}

const upperTurns: Turn[] = [
  { dice: '1 1 1 2 3', box: 'aces' }, //   3
  { dice: '2 2 2 5 6', box: 'twos' }, //   6
  { dice: '3 3 3 3 1', box: 'threes' }, // 12
  { dice: '4 4 4 1 2', box: 'fours' }, //  12
  { dice: '5 5 5 2 3', box: 'fives' }, //  15
  { dice: '6 6 6 1 2', box: 'sixes' }, //  18 → upper 66 ≥ 63: +35 (§4.1)
];

/** Classic, grand total 414: upper 66 + 35 = 101; lower 213 + Yacht bonus 100 = 313. */
export const CLASSIC_414: readonly Turn[] = [
  ...upperTurns,
  // 6 6 6 2 3, hold three sixes → 6 1, hold the six → 6: a Yacht in three rolls. 50
  { dice: '6 6 6 2 3  6 1  6', holds: [[0, 1, 2], [3]], box: 'yacht' },
  // A second Yacht, Yacht = 50: +100 (§4.3). Twos is filled, so the Joker allows any empty
  // lower box at full value (§4.4): Large Straight. 40
  { dice: '2 2 2 2 2', box: 'largeStraight' },
  { dice: '1 2 3 4 6', box: 'smallStraight' }, // 30
  { dice: '2 2 3 3 3', box: 'fullHouse' }, //     25
  { dice: '4 4 4 4 6', box: 'fourOfAKind' }, //   22
  { dice: '5 5 5 6 6', box: 'threeOfAKind' }, //  27
  { dice: '1 3 4 5 6', box: 'chance' }, //        19
];

/** Color, grand total 734: upper 101; lower boxes 333 + Yacht bonus 100 + Color Yacht bonuses 200. */
export const COLOR_734: readonly Turn[] = [
  ...upperTurns,
  // A red Color Yacht into the Yacht box: 50, and the Color Yacht bonus +100 (§5.1)
  { dice: '6r 6r 6r 6r 6r', box: 'yacht' },
  // A blue Color Yacht, Yacht = 50: +100 and +100. Joker: Twos filled → Blue Flush. 35
  { dice: '2b 2b 2b 2b 2b', box: 'blueFlush' },
  { dice: '1r 2r 3r 4r 6r', box: 'redFlush' }, //        35
  { dice: '2 3 4 5 6', box: 'largeStraight' }, //        40
  { dice: '1 2 3 4 6', box: 'smallStraight' }, //        30
  { dice: '2 2 3 3 3', box: 'fullHouse' }, //            25
  { dice: '4 4 4 4 6', box: 'fourOfAKind' }, //          22
  { dice: '5 5 5 6 6', box: 'threeOfAKind' }, //         27
  { dice: '1 3 4 5 6', box: 'chance' }, //               19
  { dice: '1g 1g 2g 5g 6g', box: 'greenFlush' }, //      35
  { dice: '1r 2r 3r 4g 6g', box: 'colorFullHouse' }, //  15
];

/**
 * Grand total 64, in either mode: 2 2 3 3 3 (colours r g b r g) every turn, the boxes in card
 * order. Twos 4, Threes 9 → upper 13, no bonus; Three of a Kind 13, Full House 25, Chance 13 →
 * lower 51; every other box 0 — no Flush, and r r g g b is no Color Full House.
 */
export function plain64(rules: RulesConfig): readonly Turn[] {
  return rules.boxes.map((box) => ({ dice: '2 2 3 3 3', box }));
}
