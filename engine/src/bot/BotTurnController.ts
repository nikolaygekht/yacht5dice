// Controller: plays the bot's turn that is due (GAME-DESIGN §8.2), one action at a time, in two
// halves so the bot can decide elsewhere (a Web Worker, step 011): question() — what the bot is to
// decide now, its view and its decision's seeds, or nothing when the turn's first roll is due; and
// apply() — the answer: the first roll, or hold the decided dice and roll, or score the box.
// step(bot) is the two together, deciding here. The controller holds the seed; the question carries
// only what the bot may see and the seeds of its own streams (§8.7, D-029).
import { DIE_INDEXES, type DiceSet } from '../dice/DiceSet';
import type { Roll } from '../dice/Die';
import type { RollController } from '../dice/RollController';
import type { Match, TurnPosition } from '../match/Match';
import type { TurnController, TurnResult } from '../match/TurnController';
import type { BoxId } from '../rules/boxes';
import { RuleViolation } from '../rules/RuleViolation';
import type { Bot } from './Bot';
import { viewFor, type BotView } from './BotView';
import type { Decision } from './Decision';
import { decisionSeeds, streamsFrom, type DecisionSeeds } from './streams';

export type BotStep =
  | { readonly kind: 'rolled'; readonly dice: Roll; /** None for the first roll: nothing to decide. */ readonly decision: Decision | null }
  | { readonly kind: 'scored'; readonly box: BoxId; readonly decision: Decision; readonly result: TurnResult };

/** What the bot is asked: what it may see, and the seeds of this decision's streams. */
export interface BotQuestion {
  readonly view: BotView;
  readonly seeds: DecisionSeeds;
}

export class BotTurnController {
  readonly #match: Match;
  readonly #turns: TurnController;

  constructor(match: Match, turns: TurnController) {
    this.#match = match;
    this.#turns = turns;
  }

  /** The decision due now; null when the turn's first roll is due (nothing to decide). Changes nothing. */
  question(): BotQuestion | null {
    const rolls = this.#rolls();
    if (!rolls?.dice) return null;
    const { round, seat } = this.#match.current as TurnPosition; // a turn is open
    return { view: viewFor(this.#match, rolls), seeds: decisionSeeds(this.#match.seed, seat, round, rolls.rollsUsed) };
  }

  /** The answer to question(): null for the first roll, else the bot's decision. */
  apply(decision: Decision | null): BotStep {
    const rolls = this.#rolls() ?? this.#turns.begin();
    if (decision === null) {
      if (rolls.dice) throw new RuleViolation('decisionDue', 'the turn has rolled: the bot is to decide');
      return { kind: 'rolled', dice: roll(rolls), decision: null };
    }
    if (!rolls.dice) throw new RuleViolation('notRolled', 'the bot decides after the first roll');
    const { action } = decision;
    if (action.kind === 'score') {
      return { kind: 'scored', box: action.box, decision, result: this.#turns.finish(action.box) };
    }
    for (const i of DIE_INDEXES) {
      const die = rolls.dice.get(i);
      if ((action.mask >> i) & 1) die.hold();
      else die.release();
    }
    return { kind: 'rolled', dice: roll(rolls), decision };
  }

  step(bot: Bot): BotStep {
    const q = this.question();
    return this.apply(q && bot.decide(q.view, streamsFrom(q.seeds)));
  }

  /** The open turn, if any — on the bot's turn only. */
  #rolls(): RollController | null {
    if (this.#match.onTurn.kind !== 'bot') throw new RuleViolation('notBot', 'the seat on turn is a person');
    return this.#turns.turn;
  }
}

function roll(rolls: RollController): Roll {
  rolls.roll();
  return (rolls.dice as DiceSet).values; // rolled just now
}
