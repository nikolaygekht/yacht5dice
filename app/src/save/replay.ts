// Entity (rule): a kept match's actions played again through the engine (D-047) — each roll keeping
// the dice its bits name, each write into its box — on a new match of the same seed, so the dice and
// the cards are the ones the match had. An action the match refuses throws (the engine's
// RuleViolation): the record no longer plays. Returns each write's result, in order.
import { DIE_INDEXES, type TurnController, type TurnResult } from '@yacht/engine';
import type { Act } from './record';

export function replay(turns: TurnController, acts: readonly Act[]): TurnResult[] {
  const written: TurnResult[] = [];
  for (const act of acts) {
    if (act.kind === 'write') {
      written.push(turns.finish(act.box));
      continue;
    }
    const rolls = turns.turn ?? turns.begin();
    const dice = rolls.dice;
    if (!dice && act.keep !== 0) throw new RangeError('the first roll of a turn keeps no dice');
    if (dice) for (const i of DIE_INDEXES) if ((act.keep >> i) & 1) dice.get(i).hold(); else dice.get(i).release();
    rolls.roll();
  }
  return written;
}

/** The bits of the dice held now: what a roll keeps. */
export function keptOf(dice: { get(i: (typeof DIE_INDEXES)[number]): { readonly held: boolean } } | null): number {
  if (!dice) return 0;
  return DIE_INDEXES.reduce<number>((bits, i) => (dice.get(i).held ? bits | (1 << i) : bits), 0);
}
