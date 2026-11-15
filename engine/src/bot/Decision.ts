// Entity (rule): what the bot decided (GAME-DESIGN §8.2, §8.9) — hold these dice and roll, or score
// in this box — with the value it saw and the next-best options. Reasons, regret and mood join in
// step 008.
import type { BoxId } from '../rules/boxes';

export type Action =
  | { readonly kind: 'hold'; /** Bit i: die i is held; never all five. */ readonly mask: number }
  | { readonly kind: 'score'; readonly box: BoxId };

export interface Choice {
  readonly action: Action;
  readonly value: number;
}

export interface Decision extends Choice {
  /** Up to three, best first. */
  readonly alternatives: readonly Choice[];
}
