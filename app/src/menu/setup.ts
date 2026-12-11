// Entity (rule): a new game's choice — the mode, the rules, the opponent for a Battle — its defaults,
// and the line-up it makes (GAME-DESIGN §7.1–7.2, D-041). The menus show Duplicate, but it cannot be
// chosen yet (D-040). The opponent is kept while Free game is chosen, so going back to Battle finds it.
import type { RulesName } from '../launch';
import { OPPONENTS, lineUpFor, type LineUp, type ModeName, type OpponentId } from '../match/lineUp';

/** Every mode the menus show; only `available` ones can be chosen. */
export type MenuMode = ModeName | 'duplicate';

export interface Setup {
  readonly mode: ModeName;
  readonly rules: RulesName;
  readonly opponent: OpponentId;
}

export const DEFAULT_SETUP: Setup = { mode: 'battle', rules: 'classic', opponent: OPPONENTS[0] };

export const MODES: readonly { readonly id: MenuMode; readonly available: boolean }[] = [
  { id: 'freeGame', available: true },
  { id: 'battle', available: true },
  { id: 'duplicate', available: false },
];

export function isAvailable(mode: MenuMode): mode is ModeName {
  return MODES.some((m) => m.id === mode && m.available);
}

/** Free game is solo for now (D-040); a Battle is the person against the chosen opponent. */
export function lineUpOf(setup: Setup): LineUp {
  return lineUpFor(setup.mode === 'battle' ? setup.opponent : null);
}
