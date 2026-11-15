// Entity (rule): E_0 of GAME-DESIGN §8.4 for every five dice of a space — the best V over the boxes
// the roll may be scored in. Exact, and cheap in Color: the Classic boxes ignore colour and the
// colour boxes ignore values (§5), so for a roll that is not a Yacht — whose legal boxes are just the
// empty ones — E_0 is the better of the best value box for its faces (252 face multisets) and the
// best colour box for its colours (21). A Yacht is valued directly: the Joker narrows its legal
// boxes (§4.4) and a Color Yacht earns its bonus (§5.1).
import { isYacht } from '../dice/combinations';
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

  const table = new Float64Array(space.count);
  for (const k of space.full) {
    const r = space.roll(k);
    if (isYacht(r)) {
      table[k] = best(legalBoxes(r, card, rules), r);
      continue;
    }
    const faces = key(r, (d) => d.face - 1);
    const colours = key(r, (d) => d.color);
    let v = byFaces.get(faces);
    if (v === undefined) byFaces.set(faces, (v = best(valueBoxes, r)));
    let c = byColours.get(colours);
    if (c === undefined) byColours.set(colours, (c = best(colourBoxes, r)));
    table[k] = Math.max(v, c);
  }
  return table;
}

/** 6^0 … 6^5, written out: no `pow` in the engine (CLAUDE.md, determinism). */
const PLACE = [1, 6, 36, 216, 1296, 7776] as const;

/** A multiset of what `of` reads from each die (0…5), as one number: a base-6 digit per value. */
function key(r: Roll, of: (d: Roll[number]) => number): number {
  let code = 0;
  for (const d of r) code += PLACE[of(d)] as number;
  return code;
}
