// Entity (rule): a bot's turn as the screen shows it (D-028, D-033, D-035) — its dice and the ones it
// keeps, the move of the decision being shown (keep these dice and roll the rest, or score N in a
// box), what it aims at; and, for debugging only, the quirk that fired and the options it weighed
// with their raw values. Plain values from what the session shows; the words are the strings'.
import { DIE_INDEXES, type Action, type BoxId, type Decision, type DieColor, type DieValue, type Face, type QuirkId, type ScoreOption } from '@yacht/engine';
import type { OpponentId } from './lineUp';

/** What the session shows of a bot's turn now, as plain values (step 012). */
export interface BotShown {
  /** The round the turn is played in: the match's own moves on as soon as it writes (step 019). */
  readonly round: number;
  readonly seat: number;
  readonly rollsUsed: 0 | 1 | 2 | 3;
  /** None before the turn's first roll. */
  readonly dice: readonly DieValue[] | null;
  /** Bit i: die i is kept by the decision shown. */
  readonly kept: number;
  /** The decision being shown; none while the bot rolls or looks. */
  readonly decision: Decision | null;
  /** What each box the dice may be written in scores, as the decision was made. */
  readonly options: readonly ScoreOption[];
}

export type Move =
  | { readonly kind: 'keep'; readonly dice: readonly DieValue[]; /** How many dice it rolls again. */ readonly rolls: number }
  | { readonly kind: 'score'; readonly box: BoxId; readonly score: number };

export interface BotDieView {
  readonly face: Face;
  readonly color: DieColor;
  readonly kept: boolean;
}

export interface BotTurnView {
  readonly seat: number;
  readonly opponent: OpponentId;
  readonly rollsUsed: 0 | 1 | 2 | 3;
  readonly dice: readonly BotDieView[] | null;
  readonly move: Move | null;
  /** What the move aims at (§8.9 `targetBoxes`); for a score, its box. */
  readonly targets: readonly BoxId[];
  /** The box written and its points, once the move is a score. */
  readonly wrote: ScoreOption | null;
  /** Shown only with ?debug (D-033, D-035). */
  readonly debug: {
    readonly quirk: QuirkId | null;
    /** The chosen and the alternatives, by value, best first. */
    readonly options: readonly { readonly move: Move; readonly value: number; readonly chosen: boolean }[];
  };
}

export function botTurnView(shown: BotShown, opponent: OpponentId): BotTurnView {
  const { decision, dice } = shown;
  const moveOf = (action: Action): Move => {
    if (action.kind === 'hold') {
      const kept = DIE_INDEXES.filter((i) => (action.mask >> i) & 1).map((i) => dice?.[i] as DieValue);
      return { kind: 'keep', dice: kept, rolls: DIE_INDEXES.length - kept.length };
    }
    const option = shown.options.find((o) => o.box === action.box);
    if (!option) throw new Error(`the decision scores in ${action.box}, which these dice were not scored for`);
    return { kind: 'score', box: action.box, score: option.score };
  };
  const move = decision && moveOf(decision.action);
  const options = decision
    ? [{ choice: decision as Decision, chosen: true }, ...decision.alternatives.map((choice) => ({ choice, chosen: false }))]
        .sort((a, b) => b.choice.value - a.choice.value)
        .map(({ choice, chosen }) => ({ move: moveOf(choice.action), value: choice.value, chosen }))
    : [];
  return {
    seat: shown.seat,
    opponent,
    rollsUsed: shown.rollsUsed,
    dice: dice && dice.map((d, i) => ({ face: d.face, color: d.color, kept: ((shown.kept >> i) & 1) === 1 })),
    move,
    targets: decision?.reason.targetBoxes ?? [],
    wrote: move?.kind === 'score' ? { box: move.box, score: move.score } : null,
    debug: { quirk: decision?.randomness.quirk ?? null, options },
  };
}
