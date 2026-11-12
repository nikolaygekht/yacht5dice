// Entity (rule): places by grand total (GAME-DESIGN §2.2). Equal totals share a place and the
// places after it are skipped — 1, 1, 3.
import type { Scorecard } from '../result/Scorecard';

export interface Standing {
  readonly seat: number;
  readonly grand: number;
  /** 1 is first. */
  readonly place: number;
}

/** One standing per card, by place; seats sharing a place stay in seat order (the sort is stable). */
export function standings(cards: readonly Scorecard[]): Standing[] {
  const grands = cards.map((card) => card.totals.grand);
  return grands
    .map((grand, seat) => ({ seat, grand, place: 1 + grands.filter((g) => g > grand).length }))
    .sort((a, b) => a.place - b.place);
}
