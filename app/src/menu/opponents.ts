// Entity (rule): the opponents as the menus show them — in the roster's order, each with its tier
// under the given rules (GAME-DESIGN §9, D-020, D-041). The tier is the engine roster's own.
import type { Tier } from '@yacht/engine';
import type { RulesName } from '../launch';
import { OPPONENTS, profileOf, type OpponentId } from '../match/lineUp';

export interface OpponentCard {
  readonly id: OpponentId;
  readonly tier: Tier;
}

export function opponentCards(rules: RulesName): OpponentCard[] {
  return OPPONENTS.map((id) => ({ id, tier: tierOf(id, rules) }));
}

export function tierOf(id: OpponentId, rules: RulesName): Tier {
  return profileOf(id).tier[rules];
}
