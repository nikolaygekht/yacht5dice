// Entity (rule): the standings (GAME-DESIGN §8.7, D-016) — every player's projected final score, the
// deficit to the best opponent, the risk it moves the bot to, and the close-out's two tests: a box
// that wins outright now, and a match already lost.
import type { Roll } from '../dice/Die';
import type { CardView } from '../result/CardView';
import { isUpperBox, type BoxId } from '../rules/boxes';
import { bonusesFor, legalBoxes, maxScoreFor, scoreFor } from '../scoring/scoring';
import type { BotView } from './BotView';
import type { ProfileParams } from './profile';
import type { BotTables } from './tables';
import { openUpper } from './value';

const open = (card: CardView) => card.rules.boxes.filter((box) => card.score(box) === null);
const bonusEarned = (card: CardView) => card.totals.upperBonus > 0;

/** Grand total + the open boxes' reserve at the player's own turns left + the bonus's chance while not yet earned. */
export function projection(card: CardView, tables: BotTables): number {
  const boxes = open(card);
  const turnsLeft = boxes.length;
  const reserve = boxes.reduce((s, box) => s + tables.reserve(box, turnsLeft), 0);
  const bonus = bonusEarned(card) ? 0 : card.rules.upperBonus.points * tables.pBonus(openUpper(card), card.totals.upper);
  return card.totals.grand + reserve + bonus;
}

/** Grand total + the most each open box can score + the upper bonus if still reachable; no future Yacht bonuses. */
export function maxPossible(card: CardView): number {
  const { rules } = card;
  const boxes = open(card);
  const most = boxes.reduce((s, box) => s + maxScoreFor(box, rules), 0);
  const upperMost = card.totals.upper + boxes.filter(isUpperBox).reduce((s, box) => s + maxScoreFor(box, rules), 0);
  const bonus = !bonusEarned(card) && upperMost >= rules.upperBonus.threshold ? rules.upperBonus.points : 0;
  return card.totals.grand + most + bonus;
}

/** The grand total if `roll` is scored in `box` now: the score, the bonuses it earns, the upper bonus it reaches. */
export function totalAfter(card: CardView, box: BoxId, roll: Roll): number {
  const { rules } = card;
  const score = scoreFor(box, roll, card, rules);
  const b = bonusesFor(box, roll, card, rules);
  const extra = b.yacht * rules.yachtBonus + b.colorYacht * (rules.colorYachtBonus ?? 0);
  const reaches =
    isUpperBox(box) && !bonusEarned(card) && card.totals.upper + score >= rules.upperBonus.threshold
      ? rules.upperBonus.points
      : 0;
  return card.totals.grand + score + extra + reaches;
}

/** The best opponent's projection minus mine; 0 with no opponent. */
export function deficit(view: BotView, tables: BotTables): number {
  if (view.opponents.length === 0) return 0;
  const best = Math.max(...view.opponents.map((c) => projection(c, tables)));
  return best - projection(view.card, tables);
}

/** λ_eff = clamp(λ + tableAwareness × clamp(D / 40, −1, 1) × 0.4, −0.5, riskMax). */
export function effectiveRisk(params: ProfileParams, d: number): number {
  const pull = Math.min(1, Math.max(-1, d / 40));
  return Math.min(params.riskMax, Math.max(-0.5, params.risk + params.tableAwareness * pull * 0.4));
}

/** The legal boxes whose score now leaves me strictly above every opponent's maximum possible; none without opponents. */
export function winningBoxes(view: BotView): BoxId[] {
  if (view.opponents.length === 0) return [];
  const best = Math.max(...view.opponents.map(maxPossible));
  return legalBoxes(view.dice, view.card, view.rules).filter((box) => totalAfter(view.card, box, view.dice) > best);
}

/** My maximum possible is below some opponent's grand total. */
export function lossCertain(view: BotView): boolean {
  return view.opponents.some((c) => maxPossible(view.card) < c.totals.grand);
}
