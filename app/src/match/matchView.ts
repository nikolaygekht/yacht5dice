// Entity (rule): what the match screen shows, as plain values — turn N of M, every seat with its
// totals and whose turn it is, the person's dice and every box written or open with what the roll
// on the table would score in it (P-3), each seat's column of the card, a bot's turn as the session
// shows it (D-028), the end. A projection of the engine's match, its open turn and what the session
// shows; every score comes from the engine. The person is seat 0.
import {
  COLOR_BOXES,
  DIE_INDEXES,
  LOWER_BOXES,
  ResultController,
  ScoringController,
  UPPER_BOXES,
  type BoxId,
  type DieColor,
  type Face,
  type Match,
  type RollController,
  type ScoreOption,
  type Scorecard,
  type Totals,
} from '@yacht/engine';
import type { RulesName } from '../launch';
import { botTurnView, type BotShown, type BotTurnView } from './botTurnView';
import type { LineUp, ModeName, Who } from './lineUp';

export interface DieView {
  readonly face: Face;
  readonly color: DieColor;
  readonly held: boolean;
  readonly canHold: boolean;
}

export type BoxState =
  | { readonly kind: 'written'; readonly score: number }
  /** Writable now: what the roll scores here, and the grand total it would leave. */
  | { readonly kind: 'open'; readonly score: number; readonly totalAfter: number }
  /** Empty, but not writable now: no roll yet, or the Joker forbids it (GAME-DESIGN §4.4). */
  | { readonly kind: 'closed' };

export interface BoxView {
  readonly box: BoxId;
  /** The person's. */
  readonly state: BoxState;
  /** Each seat's written score, in seat order; null while empty. */
  readonly bySeat: readonly (number | null)[];
}

export type SectionId = 'upper' | 'lower' | 'color';

export interface SectionView {
  readonly section: SectionId;
  readonly boxes: readonly BoxView[];
}

export interface SeatView {
  readonly who: Who;
  readonly totals: Totals;
  /** Whose turn is on screen: a bot's being shown, else the match's. */
  readonly onTurn: boolean;
  /** Its last write, as the session shows it. */
  readonly last: ScoreOption | null;
}

/** What the view is of: the rules, the line-up, whether debugging is on (D-033). */
export interface ViewSetup {
  readonly rules: RulesName;
  readonly lineUp: LineUp;
  readonly debug: boolean;
}

/** What the session shows beyond the engine's match: a bot's turn, and each seat's last write. */
export interface Shown {
  readonly bot: BotShown | null;
  readonly last: readonly (ScoreOption | null)[];
}

export const NOTHING_SHOWN: Shown = { bot: null, last: [] };

export interface MatchView {
  readonly rules: RulesName;
  readonly mode: ModeName;
  readonly seats: readonly SeatView[];
  /** The round being played; the last one once the match is over. */
  readonly round: number;
  readonly rounds: number;
  /** The person's turn: rolls used; 0 on another seat's. */
  readonly rollsUsed: 0 | 1 | 2 | 3;
  /** The person's dice; none before their first roll, or on another seat's turn. */
  readonly dice: readonly DieView[] | null;
  readonly canRoll: boolean;
  readonly sections: readonly SectionView[];
  /** Up to three boxes that score most now, ties in scorecard order; never a zero. */
  readonly best: readonly ScoreOption[];
  /** The person's. */
  readonly totals: Totals;
  readonly upperThreshold: number;
  readonly isOver: boolean;
  /** A bot's turn being shown; while it is, the person can only skip. */
  readonly bot: BotTurnView | null;
  readonly debug: boolean;
}

const SECTIONS: readonly (readonly [SectionId, readonly BoxId[]])[] = [
  ['upper', UPPER_BOXES],
  ['lower', LOWER_BOXES],
  ['color', COLOR_BOXES],
];
const BEST = 3;
const PERSON = 0;

/** The person's view of `match`; `turn` is the open turn, if any; `shown`, what the session shows. */
export function matchView(match: Match, turn: RollController | null, setup: ViewSetup, shown: Shown = NOTHING_SHOWN): MatchView {
  const card = personCard(match);
  const bot = shown.bot ? botTurnView(shown.bot, opponentAt(setup.lineUp, shown.bot.seat)) : null;
  const onTurn = bot ? bot.seat : (match.current?.seat ?? null);
  const mine = onTurn === PERSON ? turn : null; // the person's open turn, if it is theirs
  const roll = mine?.dice ?? null;
  const options = roll ? new ScoringController(match.rules).options(roll.values, card) : [];
  const open = new Map(options.map((o) => [o.box, o.score]));

  const stateOf = (box: BoxId): BoxState => {
    const written = card.score(box);
    if (written !== null) return { kind: 'written', score: written };
    const score = open.get(box);
    if (score === undefined || !roll) return { kind: 'closed' };
    const after = card.copy();
    new ResultController(after).commit(box, roll.values);
    return { kind: 'open', score, totalAfter: after.totals.grand };
  };
  const bySeat = (box: BoxId) => match.seats.map((seat) => seat.card.score(box));

  const sections = SECTIONS.map(([section, boxes]) => ({
    section,
    boxes: boxes.filter((b) => match.rules.boxes.includes(b)).map((box) => ({ box, state: stateOf(box), bySeat: bySeat(box) })),
  })).filter((s) => s.boxes.length > 0);

  const best = options
    .filter((o) => o.score > 0)
    .map((o, i) => ({ o, i }))
    .sort((a, b) => b.o.score - a.o.score || a.i - b.i)
    .slice(0, BEST)
    .map(({ o }) => o);

  return {
    rules: setup.rules,
    mode: setup.lineUp.mode,
    seats: match.seats.map((seat, i) => ({
      who: setup.lineUp.seats[i] as Who, // the line-up made the match's seats
      totals: seat.card.totals,
      onTurn: i === onTurn,
      last: shown.last[i] ?? null,
    })),
    round: match.current?.round ?? match.rules.boxes.length,
    rounds: match.rules.boxes.length,
    rollsUsed: mine?.rollsUsed ?? 0,
    dice: roll
      ? DIE_INDEXES.map((i) => {
          const die = roll.get(i);
          return { face: die.value.face, color: die.value.color, held: die.held, canHold: die.canHold };
        })
      : null,
    canRoll: onTurn !== PERSON ? false : mine ? mine.canRoll : !match.isOver,
    sections,
    best,
    totals: card.totals,
    upperThreshold: match.rules.upperBonus.threshold,
    isOver: match.isOver,
    bot,
    debug: setup.debug,
  };
}

function opponentAt(lineUp: LineUp, seat: number) {
  const who = lineUp.seats[seat];
  if (who?.kind !== 'bot') throw new Error(`seat ${seat} is not a bot's: no bot's turn to show there`);
  return who.id;
}

function personCard(match: Match): Scorecard {
  const seat = match.seats[PERSON];
  if (!seat) throw new Error('a match has at least one seat');
  return seat.card;
}
