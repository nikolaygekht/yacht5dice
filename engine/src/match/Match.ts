// Entity (thing): one match — its rules, its seats (each a kind and a card), whose turn it is and
// the dice that turn rolls from (GAME-DESIGN §2.2, §7). It guards its own rules: the line-up suits
// the mode; the turn passes on only after the seat on turn has written its box for the round; and
// nothing moves once every card is full. It plays no turn itself — that is TurnController's.
import type { DiceSource } from '../dice/DiceSource';
import type { CardView } from '../result/CardView';
import { Scorecard } from '../result/Scorecard';
import type { RulesConfig } from '../rules/config';
import { RuleViolation } from '../rules/RuleViolation';
import type { DiceSupply } from './DiceSupply';
import type { ModeRules, SeatKind } from './modes';
import { standings, type Standing } from './standings';

export interface Seat {
  readonly kind: SeatKind;
  readonly card: Scorecard;
}

export interface MatchSetup {
  readonly rules: RulesConfig;
  readonly mode: ModeRules;
  /** The seats in turn order. */
  readonly lineUp: readonly SeatKind[];
  /** An integer in 0 … 2³² − 1; the same seed and the same decisions replay the same match. */
  readonly seed: number;
}

/** Whose turn it is: round 1 … N (N = the boxes of the rules), seat 0 … in line-up order. */
export interface TurnPosition {
  readonly round: number;
  readonly seat: number;
}

export class Match {
  readonly rules: RulesConfig;
  /** For the match's own controllers (the bot's streams, §8.7) — never handed to a bot. */
  readonly seed: number;
  readonly seats: readonly Seat[];
  readonly #dice: DiceSupply;
  readonly #atRoundStart: boolean;
  /** Each card as it stood when the round began. */
  #roundStart: readonly CardView[];
  #current: TurnPosition | null = { round: 1, seat: 0 };

  constructor({ rules, mode, lineUp, seed }: MatchSetup) {
    if (!mode.allows(lineUp)) {
      throw new RuleViolation('lineUp', `this mode does not allow the line-up ${lineUp.join(', ')}`);
    }
    this.rules = rules;
    this.seed = seed;
    this.seats = lineUp.map((kind) => ({ kind, card: new Scorecard(rules) }));
    this.#dice = mode.dice(seed, lineUp.length, rules.boxes.length);
    this.#atRoundStart = mode.opponentsAtRoundStart;
    this.#roundStart = this.seats.map((s) => s.card.copy());
  }

  /** The turn that is due; none once the match is over. */
  get current(): TurnPosition | null {
    return this.#current;
  }

  get isOver(): boolean {
    return this.#current === null;
  }

  /** The seat whose turn is due. */
  get onTurn(): Seat {
    // The index is always a seat: advance() wraps it at the line-up's length.
    return this.seats[this.#due().seat] as Seat;
  }

  /** The dice the turn that is due rolls from. */
  get dice(): DiceSource {
    const { round, seat } = this.#due();
    return this.#dice.sourceFor(seat, round);
  }

  /** Passes the turn to the next seat, or the next round; after the last turn the match is over. */
  advance(): void {
    const { round, seat } = this.#due();
    if (this.onTurn.card.filled !== round) {
      throw new RuleViolation('boxNotWritten', `seat ${seat} has not written its box for round ${round}`);
    }
    const next = seat + 1 < this.seats.length ? { round, seat: seat + 1 } : { round: round + 1, seat: 0 };
    this.#current = next.round <= this.rules.boxes.length ? next : null;
    if (next.round > round) this.#roundStart = this.seats.map((s) => s.card.copy());
  }

  /** The other seats' cards, in seat order, as the mode lets `seat` see them (§8.7). */
  opponentsOf(seat: number): readonly CardView[] {
    const cards = this.#atRoundStart ? this.#roundStart : this.seats.map((s) => s.card);
    return cards.filter((_, i) => i !== seat);
  }

  /** Places by grand total so far; final once the match is over. */
  get standings(): Standing[] {
    return standings(this.seats.map((s) => s.card));
  }

  #due(): TurnPosition {
    if (this.#current === null) throw new RuleViolation('matchOver', 'the match is over');
    return this.#current;
  }
}
