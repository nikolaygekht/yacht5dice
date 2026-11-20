// Entity (rule): what the bot may see (GAME-DESIGN §8.1) — the rules, the dice on the table, the
// rolls used, its own card (read-only), the turns left, and its opponents' cards as the mode lets it
// see them (§8.7: in Duplicate as at the start of the round). Nothing else: no seed, no dice supply.
// Fairness is what the bot is handed, not a promise not to look.
import type { Roll } from '../dice/Die';
import type { RollNumber } from '../dice/DiceSource';
import type { RollController } from '../dice/RollController';
import type { Match, TurnPosition } from '../match/Match';
import type { CardView } from '../result/CardView';
import { RuleViolation } from '../rules/RuleViolation';
import type { RulesConfig } from '../rules/config';

export interface BotView {
  readonly rules: RulesConfig;
  readonly dice: Roll;
  readonly rollsUsed: RollNumber;
  readonly card: CardView;
  /** Turns left in the match, this one included: 1 on the last turn. */
  readonly turnsLeft: number;
  /** The other seats' cards, read-only (§8.7). */
  readonly opponents: readonly CardView[];
}

/** The view of the seat on turn, over the open turn's rolls. */
export function viewFor(match: Match, rolls: RollController): BotView {
  const dice = rolls.dice;
  if (!dice) throw new RuleViolation('notRolled', 'the bot sees the dice after the first roll');
  const card = match.onTurn.card;
  // A turn with dice is open, so the match has a current turn and at least one roll was used.
  const { round, seat } = match.current as TurnPosition;
  return {
    rules: match.rules,
    dice: dice.values,
    rollsUsed: rolls.rollsUsed as RollNumber,
    card,
    turnsLeft: match.rules.boxes.length - round + 1,
    opponents: match.opponentsOf(seat),
  };
}
