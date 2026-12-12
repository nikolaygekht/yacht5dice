// Controller: plays the turn that is due (GAME-DESIGN §2.1, §7). begin() opens it for the seat on
// turn, with the dice the match gives that turn; finish(box) commits the chosen box into that
// seat's card and passes the turn on. It never asks which mode it is in — the match's dice know.
import { RollController } from '../dice/RollController';
import { ResultController } from '../result/ResultController';
import type { BoxId } from '../rules/boxes';
import { RuleViolation } from '../rules/RuleViolation';
import type { Match, TurnPosition } from './Match';

/** A turn written: where it was played, the box and the score written in it (its bonuses are the card's). */
export interface TurnResult {
  readonly round: number;
  readonly seat: number;
  readonly box: BoxId;
  readonly score: number;
}

export class TurnController {
  readonly #match: Match;
  #turn: RollController | null = null;

  constructor(match: Match) {
    this.#match = match;
  }

  /** The open turn's rolls; none between turns. */
  get turn(): RollController | null {
    return this.#turn;
  }

  get canBegin(): boolean {
    return this.#turn === null && !this.#match.isOver;
  }

  /** A turn is open and rolled at least once (§2.1). */
  get canFinish(): boolean {
    return this.#turn?.dice != null;
  }

  /** Opens the turn that is due: its rolls, from the dice the match gives it. */
  begin(): RollController {
    if (this.#turn) throw new RuleViolation('turnOpen', 'a turn is already open');
    this.#turn = new RollController(this.#match.dice);
    return this.#turn;
  }

  /**
   * Writes the open turn's dice into `box` of the seat on turn and passes the turn on; returns what
   * was written, where. A box the rules refuse leaves the turn open, so another can be chosen.
   */
  finish(box: BoxId): TurnResult {
    const turn = this.#turn;
    if (!turn) throw new RuleViolation('noTurn', 'no turn is open');
    if (!turn.dice) throw new RuleViolation('notRolled', 'a turn is scored after its first roll');
    const { round, seat } = this.#match.current as TurnPosition; // a turn is open
    const score = new ResultController(this.#match.onTurn.card).commit(box, turn.dice.values);
    this.#match.advance();
    this.#turn = null;
    return { round, seat, box, score };
  }
}
