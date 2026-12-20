// Entity (rule): layer 3 of the bots' randomness (GAME-DESIGN §8.8, §9.2) — the in-character
// mistakes, as 008's DESIGN.md makes them exact. Each quirk is a trigger on what the bot sees and an
// effect on this one decision: a hold, a box, or a parameter for this decision only. A forced box
// comes from legalBoxes; a forced hold never holds all five. Whether it fires (its p) and that it
// never does at a close-out are the bot's business, not this module's.
import { colorCount, faceCount, longestRun, maxFaceCount } from '../dice/combinations';
import type { DieColor, Face, Roll } from '../dice/Die';
import { upperBoxFor, type BoxId } from '../rules/boxes';
import { legalBoxes } from '../scoring/scoring';
import type { BotView } from './BotView';
import { contributing } from './naiveHold';
import { modeOf, type ProfileParams, type QuirkId } from './profile';

export type QuirkEffect =
  | { readonly kind: 'hold'; readonly mask: number }
  | { readonly kind: 'score'; readonly box: BoxId }
  | { readonly kind: 'params'; readonly params: Partial<ProfileParams> };

const COLOURS: readonly DieColor[] = [0, 1, 2];
const FACES: readonly Face[] = [1, 2, 3, 4, 5, 6];

const maskWhere = (dice: Roll, keep: (i: number) => boolean) => dice.reduce((m, _, i) => (keep(i) ? m | (1 << i) : m), 0);

/** The colour with the most dice and how many; the lower index on a tie (§3). */
function mainColour(dice: Roll): { colour: DieColor; count: number } {
  return COLOURS.reduce(
    (best, colour) => {
      const count = colorCount(dice, colour);
      return count > best.count ? { colour, count } : best;
    },
    { colour: 0 as DieColor, count: -1 },
  );
}

/** The effect of quirk `id` on this decision if its trigger holds, else null; `value` is V of a box. */
export function triggered(id: QuirkId, view: BotView, value: (box: BoxId) => number): QuirkEffect | null {
  const { dice, card, rules } = view;
  const rollsLeft = view.rollsUsed < 3;
  const colour = modeOf(rules) === 'color';
  const legal = legalBoxes(dice, card, rules);
  const main = mainColour(dice);
  const holdColour = () => maskWhere(dice, (i) => (dice[i] as Roll[number]).color === main.colour);

  switch (id) {
    case 'tema.colourful':
      return colour && rollsLeft && main.count >= 3 && main.count < 5 ? { kind: 'hold', mask: holdColour() } : null;
    case 'tema.chanceJustInCase':
      return legal.includes('chance') && Math.max(...legal.map(value)) < 15 ? { kind: 'score', box: 'chance' } : null;
    case 'zina.yachtFrivolous': {
      if (view.rollsUsed !== 2 || maxFaceCount(dice) < 4 || card.score('yacht') !== null) return null;
      const face = FACES.find((f) => faceCount(dice, f) >= 4) as Face;
      const boxes = [upperBoxFor(face), 'fourOfAKind' as const].filter((b) => legal.includes(b));
      if (boxes.length === 0) return null;
      const best = boxes.reduce((a, b) => (value(b) > value(a) ? b : a), boxes[0] as BoxId);
      return { kind: 'score', box: best };
    }
    case 'lekha.bigOrNothing': {
      const run = longestRun(dice);
      return rollsLeft && run === 4 && legal.includes('largeStraight') ? { kind: 'hold', mask: contributing('largeStraight', dice) } : null;
    }
    case 'lekha.luckySixes': {
      const sixes = faceCount(dice, 6);
      return view.rollsUsed === 1 && sixes >= 2 && sixes < 5 ? { kind: 'hold', mask: maskWhere(dice, (i) => (dice[i] as Roll[number]).face === 6) } : null;
    }
    case 'iris.colourOverNumbers':
      return colour && rollsLeft && main.count >= 3 && main.count < 5 && maxFaceCount(dice) >= 3 ? { kind: 'hold', mask: holdColour() } : null;
    case 'fedor.missedFlush':
      return colour && main.count >= 4 ? { kind: 'params', params: { colorAwareness: 0 } } : null;
  }
}
