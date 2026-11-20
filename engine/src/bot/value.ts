// Entity (rule): the value of scoring a roll in a box, V(b, d) of GAME-DESIGN §8.3 — the points
// now, weighted by the bot's style; what the box does to the chance of the upper bonus; the Yacht and
// Color Yacht bonuses it earns; minus what the box would have yielded if left for later.
import type { Roll } from '../dice/Die';
import type { CardView } from '../result/CardView';
import { COLOR_BOXES, isUpperBox, UPPER_BOXES, type BoxId } from '../rules/boxes';
import { bonusesFor, scoreFor } from '../scoring/scoring';
import type { ProfileParams } from './profile';
import type { BotTables } from './tables';

/** What V reads besides the box and the roll: the card, the turns left, the bot's parameters and tables. */
export interface ValueContext {
  readonly card: CardView;
  /** This turn included. */
  readonly turnsLeft: number;
  readonly params: ProfileParams;
  readonly tables: BotTables;
}

/** The open upper boxes as bits: bit f − 1 for face f. */
export function openUpper(card: CardView): number {
  let open = 0;
  UPPER_BOXES.forEach((box, i) => {
    if (card.score(box) === null) open |= 1 << i;
  });
  return open;
}

const isColorBox = (box: BoxId): boolean => (COLOR_BOXES as readonly BoxId[]).includes(box);

/** V's upper-bonus term (§8.3): bonusW × the bonus × the change in its chance; 0 for a lower box. */
export function bonusEffectOf(box: BoxId, roll: Roll, ctx: ValueContext): number {
  if (!isUpperBox(box)) return 0;
  const { card, params, tables } = ctx;
  const score = scoreFor(box, roll, card, card.rules);
  const open = openUpper(card);
  const upper = card.totals.upper;
  const before = tables.pBonus(open, upper);
  const after = tables.pBonus(open & ~(1 << UPPER_BOXES.indexOf(box)), upper + score);
  return params.bonusW * card.rules.upperBonus.points * (after - before);
}

export function boxValue(box: BoxId, roll: Roll, ctx: ValueContext): number {
  const { card, params, tables } = ctx;
  const rules = card.rules;
  const colour = isColorBox(box) ? params.colorAwareness : 1;
  const score = scoreFor(box, roll, card, rules);

  const bonusEffect = bonusEffectOf(box, roll, ctx);

  const bonuses = bonusesFor(box, roll, card, rules);
  const extra = bonuses.yacht * rules.yachtBonus + bonuses.colorYacht * (rules.colorYachtBonus ?? 0);
  const reserve = params.reserveW * colour * tables.reserve(box, ctx.turnsLeft);

  return (params.boxW[box] ?? 1) * colour * score + bonusEffect + extra - reserve;
}
