// Controller: plays the bot's next action in the turn that is due (GAME-DESIGN §8.2). No turn open —
// begin it and roll. Otherwise show the bot what it may see and do what it decides: hold its dice and
// roll, or score its box. One action per call, so a screen can show the bot's turn step by step.
import { DIE_INDEXES, type DiceSet } from '../dice/DiceSet';
import type { Roll } from '../dice/Die';
import type { RollController } from '../dice/RollController';
import type { Match, TurnPosition } from '../match/Match';
import type { TurnController } from '../match/TurnController';
import type { BoxId } from '../rules/boxes';
import { RuleViolation } from '../rules/RuleViolation';
import type { Bot } from './Bot';
import { viewFor } from './BotView';
import type { Decision } from './Decision';
import { decisionStreams } from './streams';

export type BotStep =
  | { readonly kind: 'rolled'; readonly dice: Roll; /** None for the first roll: nothing to decide. */ readonly decision: Decision | null }
  | { readonly kind: 'scored'; readonly box: BoxId; readonly decision: Decision };

export class BotTurnController {
  readonly #match: Match;
  readonly #turns: TurnController;

  constructor(match: Match, turns: TurnController) {
    this.#match = match;
    this.#turns = turns;
  }

  step(bot: Bot): BotStep {
    const match = this.#match;
    if (match.onTurn.kind !== 'bot') throw new RuleViolation('notBot', 'the seat on turn is a person');
    const rolls = this.#turns.turn ?? this.#turns.begin();
    if (!rolls.dice) return { kind: 'rolled', dice: roll(rolls), decision: null };

    // the bot's own streams for this decision (§8.7) — from the seed, which the bot never sees
    const { round, seat } = match.current as TurnPosition;
    const decision = bot.decide(viewFor(match, rolls), decisionStreams(match.seed, seat, round, rolls.rollsUsed));
    const { action } = decision;
    if (action.kind === 'score') {
      this.#turns.finish(action.box);
      return { kind: 'scored', box: action.box, decision };
    }
    for (const i of DIE_INDEXES) {
      const die = rolls.dice.get(i);
      if ((action.mask >> i) & 1) die.hold();
      else die.release();
    }
    return { kind: 'rolled', dice: roll(rolls), decision };
  }
}

function roll(rolls: RollController): Roll {
  rolls.roll();
  return (rolls.dice as DiceSet).values; // rolled just now
}
