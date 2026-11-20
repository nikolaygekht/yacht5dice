// Entity (rule): what a hold aims at (GAME-DESIGN §8.9, `reason.targetBoxes`) — of the positions one
// roll from the held dice, which box is the best to score in, by probability; the boxes that are best
// in at least 20% of them, most likely first. The probabilities spread forward a die at a time over
// the dice space, so they are exact.
import type { Roll } from '../dice/Die';
import type { BoxId } from '../rules/boxes';
import type { DiceSpace } from './diceSpace';

/** A box is a target when it is the best in at least this share of the outcomes (§8.9 [proposal]). */
const TARGET_SHARE = 0.2;

/** `best[k]`: the best box to score the five dice `k` in (scoreNow's). */
export function targetBoxes(space: DiceSpace, dice: Roll, mask: number, best: readonly (BoxId | undefined)[]): BoxId[] {
  const start = space.held(dice, mask);
  let layer = new Map<number, number>([[start, 1]]);
  for (let size = space.size(start); size < 5; size++) {
    const next = new Map<number, number>();
    for (const [k, p] of layer) {
      for (let x = 0; x < space.symbols; x++) {
        const j = space.add(k, x);
        next.set(j, (next.get(j) ?? 0) + p / space.symbols);
      }
    }
    layer = next;
  }
  const byBox = new Map<BoxId, number>();
  for (const [k, p] of layer) {
    const box = best[k] as BoxId;
    byBox.set(box, (byBox.get(box) ?? 0) + p);
  }
  return [...byBox]
    .filter(([, p]) => p >= TARGET_SHARE)
    .sort((a, b) => b[1] - a[1])
    .map(([box]) => box);
}
