// Entity (rule): E_0 of GAME-DESIGN §8.4 for every five dice of a space — the best V over the boxes
// the roll may be scored in. Exact, and cheap in Color: the Classic boxes ignore colour and the
// colour boxes ignore values (§5), so for a roll that is not a Yacht — whose legal boxes are just the
// empty ones — E_0 is the better of the best value box for its faces (252 face multisets) and the
// best colour box for its colours (21). A Yacht is valued directly: the Joker narrows its legal
// boxes (§4.4) and a Color Yacht earns its bonus (§5.1).
import type { Roll } from '../dice/Die';
import type { CardView } from '../result/CardView';
import { COLOR_BOXES, type BoxId } from '../rules/boxes';
import type { RulesConfig } from '../rules/config';
import { legalBoxes } from '../scoring/scoring';
import type { DiceSpace } from './diceSpace';

/** E_0 by multiset index, set at the five-dice ones; `value` is V(box, roll) for this decision. */
export function scoreNow(
  space: DiceSpace,
  card: CardView,
  rules: RulesConfig,
  value: (box: BoxId, roll: Roll) => number,
): Float64Array {
  const empty = rules.boxes.filter((box) => card.score(box) === null);
  const colourBoxes = empty.filter((box) => (COLOR_BOXES as readonly BoxId[]).includes(box));
  const valueBoxes = empty.filter((box) => !colourBoxes.includes(box));
  const best = (boxes: readonly BoxId[], r: Roll) => Math.max(...boxes.map((box) => value(box, r)));
  const byFaces = new Map<number, number>();
  const byColours = new Map<number, number>();

  // a roll is built only for the first multiset of each face set and colour set, and for Yachts
  const table = new Float64Array(space.count);
  for (const k of space.full) {
    if (space.isYacht(k)) {
      const r = space.roll(k);
      table[k] = best(legalBoxes(r, card, rules), r);
      continue;
    }
    let v = byFaces.get(space.faces(k));
    if (v === undefined) byFaces.set(space.faces(k), (v = best(valueBoxes, space.roll(k))));
    let c = byColours.get(space.colours(k));
    if (c === undefined) byColours.set(space.colours(k), (c = best(colourBoxes, space.roll(k))));
    table[k] = Math.max(v, c);
  }
  return table;
}
