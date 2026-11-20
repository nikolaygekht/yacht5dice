// Entity (rule): what the bot decided and why (GAME-DESIGN §8.2, §8.9) — hold these dice and roll, or
// score in this box; the value it saw, the next-best options, and the explanation: what it aims at,
// the bonus and the standings in it, how far chance took it from the best, a quirk, the mood.
import type { BoxId } from '../rules/boxes';
import type { Mood } from './mood';
import type { QuirkId } from './profile';

export type Action =
  | { readonly kind: 'hold'; /** Bit i: die i is held; never all five. */ readonly mask: number }
  | { readonly kind: 'score'; readonly box: BoxId };

export interface Choice {
  readonly action: Action;
  readonly value: number;
}

export interface Reason {
  /** A score: its box. A hold: the boxes best to score in one roll from it, ≥ 20%, most likely first. */
  readonly targetBoxes: readonly BoxId[];
  /** A score: the upper-bonus term of V (§8.3); a hold: 0. */
  readonly bonusEffect: number;
  /** λ_eff − λ: what the standings did to the risk (§8.7). */
  readonly tableEffect: number;
}

export interface Randomness {
  /** U_best − U(chosen): 0 when the best was taken (§8.8 layer 1). */
  readonly regret: number;
  /** The in-character mistake that decided this, if one did (layer 3). */
  readonly quirk?: QuirkId;
}

export interface Decision extends Choice {
  /** Up to three, best first. */
  readonly alternatives: readonly Choice[];
  readonly reason: Reason;
  readonly randomness: Randomness;
  /** This match's mood (layer 2). */
  readonly mood: Mood;
}
