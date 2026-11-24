// Entity (rule): what the match screen shows, as plain values — turn N of M, the dice, every box
// written or open with what the roll on the table would score in it (P-3), the totals, the end.
// A projection of the engine's match and its open turn; every score comes from the engine.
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
  readonly state: BoxState;
}

export type SectionId = 'upper' | 'lower' | 'color';

export interface SectionView {
  readonly section: SectionId;
  readonly boxes: readonly BoxView[];
}

export interface MatchView {
  readonly rules: RulesName;
  /** The round being played; the last one once the match is over. */
  readonly round: number;
  readonly rounds: number;
  readonly rollsUsed: 0 | 1 | 2 | 3;
  /** None before the turn's first roll. */
  readonly dice: readonly DieView[] | null;
  readonly canRoll: boolean;
  readonly sections: readonly SectionView[];
  /** Up to three boxes that score most now, ties in scorecard order; never a zero. */
  readonly best: readonly ScoreOption[];
  readonly totals: Totals;
  readonly upperThreshold: number;
  readonly isOver: boolean;
}

const SECTIONS: readonly (readonly [SectionId, readonly BoxId[]])[] = [
  ['upper', UPPER_BOXES],
  ['lower', LOWER_BOXES],
  ['color', COLOR_BOXES],
];
const BEST = 3;

/** The person's view of `match`; `turn` is the open turn, if any. One seat: the person is seat 0. */
export function matchView(match: Match, turn: RollController | null, rules: RulesName): MatchView {
  const card = personCard(match);
  const roll = turn?.dice ?? null;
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

  const sections = SECTIONS.map(([section, boxes]) => ({
    section,
    boxes: boxes.filter((b) => match.rules.boxes.includes(b)).map((box) => ({ box, state: stateOf(box) })),
  })).filter((s) => s.boxes.length > 0);

  const best = options
    .filter((o) => o.score > 0)
    .map((o, i) => ({ o, i }))
    .sort((a, b) => b.o.score - a.o.score || a.i - b.i)
    .slice(0, BEST)
    .map(({ o }) => o);

  return {
    rules,
    round: match.current?.round ?? match.rules.boxes.length,
    rounds: match.rules.boxes.length,
    rollsUsed: turn?.rollsUsed ?? 0,
    dice: roll
      ? DIE_INDEXES.map((i) => {
          const die = roll.get(i);
          return { face: die.value.face, color: die.value.color, held: die.held, canHold: die.canHold };
        })
      : null,
    canRoll: turn ? turn.canRoll : !match.isOver,
    sections,
    best,
    totals: card.totals,
    upperThreshold: match.rules.upperBonus.threshold,
    isOver: match.isOver,
  };
}

function personCard(match: Match): Scorecard {
  const seat = match.seats[0];
  if (!seat) throw new Error('a match has at least one seat');
  return seat.card;
}
