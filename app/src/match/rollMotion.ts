// Entity (rule): a roll's motion (UI.md §4, D-059) — which dice tumble, when each lands, how long
// the whole roll takes. The rolled dice land one after another, the first at 0.45 s, 60 ms apart;
// held dice stay still. Every number of the motion is here; the CSS reads them as custom properties.
import { DIE_INDEXES } from '@yacht/engine';

/** The first die lands this long after the roll. */
export const FIRST_LANDS_MS = 450;
/** Each next die lands this much later. */
export const NEXT_LANDS_MS = 60;
/** A die's face flicks this often while it is in the air. */
export const FLICK_MS = 110;

/** A die's part in a roll: the roll's id, so a second roll starts afresh, and when the die lands. */
export interface DieMotion {
  readonly id: number;
  readonly lands: number;
}

/** A roll as shown: each die's motion — none for a die that stays — and when the last one lands. */
export interface RollMotion {
  readonly id: number;
  readonly dice: readonly (DieMotion | null)[];
  readonly landed: number;
}

/** The roll `id` of every die whose bit in `kept` is clear: the first roll of a turn keeps none. */
export function rollMotion(id: number, kept: number): RollMotion {
  let k = 0;
  const dice = DIE_INDEXES.map((i) => ((kept >> i) & 1 ? null : { id, lands: FIRST_LANDS_MS + NEXT_LANDS_MS * k++ }));
  return { id, dice, landed: landingMs(k) };
}

/** How long `count` rolled dice take to land: nothing to wait for when none moves. */
export function landingMs(count: number): number {
  return count === 0 ? 0 : FIRST_LANDS_MS + NEXT_LANDS_MS * (count - 1);
}

/** The bits of the dice held: what a roll keeps. */
export function keptBits(held: readonly boolean[]): number {
  return held.reduce((bits, h, i) => (h ? bits | (1 << i) : bits), 0);
}
