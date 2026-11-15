// Entity (rule): what one match tells the tables (GAME-DESIGN §10.1, "what is measured"). After each
// turn, every box still open is one Reserve observation — at turnsLeft = the turns after + 1, worth
// the points that box ends the match with — and the upper state is one UpperTable observation, worth
// whether the match made the bonus. The start of the match is an upper state too.
import { UPPER_BOXES, type BoxId, type CardView, type RulesConfig } from '@yacht/engine';

/** The card right after a turn is scored. */
export interface Snapshot {
  /** Turns still to play after this one. */
  readonly turnsAfter: number;
  readonly open: readonly BoxId[];
  /** The open upper boxes: bit f − 1 for face f. */
  readonly openUpper: number;
  readonly upperTotal: number;
}

export interface ReserveObservation {
  readonly box: BoxId;
  readonly turnsLeft: number;
  readonly points: number;
}

export interface UpperObservation {
  readonly openUpper: number;
  readonly upperTotal: number;
  readonly made: boolean;
}

export interface Observations {
  readonly reserve: readonly ReserveObservation[];
  /** Each upper state below the threshold once per match. */
  readonly upper: readonly UpperObservation[];
}

export function snapshot(card: CardView, turnsAfter: number): Snapshot {
  let openUpper = 0;
  UPPER_BOXES.forEach((box, i) => {
    if (card.score(box) === null) openUpper |= 1 << i;
  });
  return {
    turnsAfter,
    open: card.rules.boxes.filter((box) => card.score(box) === null),
    openUpper,
    upperTotal: card.totals.upper,
  };
}

export function observe(rules: RulesConfig, snapshots: readonly Snapshot[], final: CardView): Observations {
  const reserve: ReserveObservation[] = [];
  for (const s of snapshots) {
    for (const box of s.open) reserve.push({ box, turnsLeft: s.turnsAfter + 1, points: final.score(box) as number });
  }

  const made = final.totals.upperBonus > 0;
  const upper: UpperObservation[] = [];
  const seen = new Set<number>();
  const start = { openUpper: (1 << UPPER_BOXES.length) - 1, upperTotal: 0 };
  for (const { openUpper, upperTotal } of [start, ...snapshots]) {
    const key = openUpper * 1024 + upperTotal;
    if (upperTotal >= rules.upperBonus.threshold || seen.has(key)) continue;
    seen.add(key);
    upper.push({ openUpper, upperTotal, made });
  }
  return { reserve, upper };
}
