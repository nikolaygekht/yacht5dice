// Entity (rule): who plays and in which mode, set up once at the start (DEV_APPROACH §3.2) — the
// solo Free game or two people face to face, a Battle or a Duplicate against one bot, the person
// first (GAME-DESIGN §7.1–7.3, D-042). Face to face, who moves first is drawn from each match's seed.
// Everything downstream reads the line-up; nothing asks again which mode it is.
import { battle, duplicate, firstSeat, freeGame, roster, type ModeRules, type Profile, type SeatKind } from '@yacht/engine';

/** The roster's ids, in its order (§9). */
export const OPPONENTS = ['tema', 'zina', 'lekha', 'iris', 'fedor', 'margo', 'magistr'] as const;
export type OpponentId = (typeof OPPONENTS)[number];

export function isOpponent(value: string): value is OpponentId {
  return (OPPONENTS as readonly string[]).includes(value);
}

export function profileOf(id: OpponentId): Profile {
  const profile = roster.find((p) => p.id === id);
  if (!profile) throw new Error(`the roster has no ${id}`);
  return profile;
}

export type ModeName = 'freeGame' | 'battle' | 'duplicate';

/** A person plays under a name face to face; with none, they are "You". */
export type Who = { readonly kind: 'person'; readonly name?: string } | { readonly kind: 'bot'; readonly id: OpponentId };

export interface LineUp {
  readonly mode: ModeName;
  /** In turn order; the person is seat 0. */
  readonly seats: readonly Who[];
}

export function lineUpFor(opponent: OpponentId | null): LineUp {
  return opponent === null
    ? { mode: 'freeGame', seats: [{ kind: 'person' }] }
    : { mode: 'battle', seats: [{ kind: 'person' }, { kind: 'bot', id: opponent }] };
}

const MODES: Record<ModeName, ModeRules> = { freeGame, battle, duplicate };

export function modeRules(mode: ModeName): ModeRules {
  return MODES[mode];
}

export function seatKinds(lineUp: LineUp): SeatKind[] {
  return lineUp.seats.map((w) => (w.kind === 'person' ? 'human' : 'bot'));
}

/**
 * The line-up in turn order for the match of `seed`: two people face to face draw who moves first
 * (GAME-DESIGN §7.1); with a bot the person stays first (§7.2, §7.3).
 */
export function inTurnOrder(lineUp: LineUp, seed: number): LineUp {
  if (lineUp.mode !== 'freeGame' || lineUp.seats.length < 2) return lineUp;
  const first = firstSeat(seed, lineUp.seats.length);
  return { ...lineUp, seats: [...lineUp.seats.slice(first), ...lineUp.seats.slice(0, first)] };
}
