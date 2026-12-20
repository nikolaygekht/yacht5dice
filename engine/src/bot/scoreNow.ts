// Entity (rule): E_0 of GAME-DESIGN §8.4 for every five dice of a space — the best V over the boxes
// the roll may be scored in. Exact, and cheap in Color: the Classic boxes ignore colour and the
// colour boxes ignore values (§5), so for a roll that is not a Yacht — whose legal boxes are just the
// empty ones — E_0 is the better of the best value box for its faces (252 face multisets) and the
// best colour box for its colours (21). A Yacht is valued directly: under the Joker it scores every
// box at full value (§4.4, D-053) and a Color Yacht earns its bonus (§5.1).
import type { Roll } from '../dice/Die';
import type { CardView } from '../result/CardView';
import { COLOR_BOXES, type BoxId } from '../rules/boxes';
import type { RulesConfig } from '../rules/config';
import { legalBoxes } from '../scoring/scoring';
import type { DiceSpace } from './diceSpace';

/** E_0 by multiset index, and the box that gives it — set at the five-dice ones. */
export interface ScoreNow {
  readonly e0: Float64Array;
  /** The best box to score each five dice in (for §8.9's targetBoxes); the first on a tie. */
  readonly best: readonly (BoxId | undefined)[];
}

/** `value` is V(box, roll) for this decision. */
export function scoreNow(
  space: DiceSpace,
  card: CardView,
  rules: RulesConfig,
  value: (box: BoxId, roll: Roll) => number,
): ScoreNow {
  const empty = rules.boxes.filter((box) => card.score(box) === null);
  const colourBoxes = empty.filter((box) => (COLOR_BOXES as readonly BoxId[]).includes(box));
  const valueBoxes = empty.filter((box) => !colourBoxes.includes(box));
  const NONE = { value: Number.NEGATIVE_INFINITY, box: undefined as BoxId | undefined };
  const bestOf = (boxes: readonly BoxId[], r: Roll) =>
    boxes.reduce((b, box) => {
      const v = value(box, r);
      return v > b.value ? { value: v, box } : b;
    }, NONE);
  const byFaces = new Map<number, typeof NONE>();
  const byColours = new Map<number, typeof NONE>();

  // a roll is built only for the first multiset of each face set and colour set, and for Yachts
  const e0 = new Float64Array(space.count);
  const best: (BoxId | undefined)[] = [];
  for (const k of space.full) {
    let b: typeof NONE;
    if (space.isYacht(k)) {
      const r = space.roll(k);
      b = bestOf(legalBoxes(r, card, rules), r);
    } else {
      let v = byFaces.get(space.faces(k));
      if (v === undefined) {
        v = bestOf(valueBoxes, space.roll(k));
        byFaces.set(space.faces(k), v);
      }
      let c = byColours.get(space.colours(k));
      if (c === undefined) {
        c = bestOf(colourBoxes, space.roll(k));
        byColours.set(space.colours(k), c);
      }
      b = c.value > v.value ? c : v;
    }
    e0[k] = b.value;
    best[k] = b.box;
  }
  return { e0, best };
}
