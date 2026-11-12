// Entity (rule, implements DiceSupply): dice for Duplicate — the scenario S[t][k][i] of
// GAME-DESIGN §7.3, drawn in full from the match seed before the first turn, in the order turn,
// roll, position. Roll k of turn t gives die i the face S[t][k][i] whoever rolls it, so equal holds
// give equal dice. Only one turn's source is ever handed out, never the scenario.
import type { Roll } from '../dice/Die';
import type { DiceSource } from '../dice/DiceSource';
import { RandomDiceSource } from '../random/RandomDiceSource';
import { createRng, deriveSeed, PURPOSE } from '../random/rng';
import type { DiceSupply } from './DiceSupply';

/** One turn of the scenario: its three rolls, five dice each. */
type ScenarioTurn = readonly [Roll, Roll, Roll];

export class DuplicateScenario implements DiceSupply {
  readonly #turns: readonly ScenarioTurn[];

  constructor(seed: number, rounds: number) {
    const source = new RandomDiceSource(createRng(deriveSeed(seed, PURPOSE.scenario)));
    const roll = (): Roll => [source.dieFor(), source.dieFor(), source.dieFor(), source.dieFor(), source.dieFor()];
    this.#turns = Array.from({ length: rounds }, (): ScenarioTurn => [roll(), roll(), roll()]);
  }

  /** Turn `round`'s dice — the same for every seat. */
  sourceFor(_seat: number, round: number): DiceSource {
    const turn = this.#turns[round - 1];
    if (!turn) throw new RangeError(`the scenario has no turn ${round}`);
    return { dieFor: (roll, index) => turn[roll - 1][index] };
  }
}
