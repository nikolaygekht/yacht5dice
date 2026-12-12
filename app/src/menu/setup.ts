// Entity (rule): a new game's choice — the mode, the rules, the opponent for a Battle or a Duplicate,
// alone or face to face with the two names for Free game — its defaults, and the line-up it makes
// (GAME-DESIGN §7, D-041, D-042). The opponent and the names are kept while another mode is chosen,
// so going back finds them.
import type { RulesName } from '../launch';
import { OPPONENTS, type LineUp, type ModeName, type OpponentId } from '../match/lineUp';
import { t } from '../strings';

export type MenuMode = ModeName;

/** Free game: one person alone, or two face to face on one device (D-042). */
export type Players = 'solo' | 'faceToFace';

export interface Setup {
  readonly mode: ModeName;
  readonly rules: RulesName;
  readonly opponent: OpponentId;
  readonly players: Players;
  /** As typed; empty plays as "Player 1", "Player 2". */
  readonly names: readonly [string, string];
}

/** The longest name shown (D-042). */
export const NAME_MAX = 16;

export const DEFAULT_SETUP: Setup = { mode: 'battle', rules: 'classic', opponent: OPPONENTS[0], players: 'solo', names: ['', ''] };

export const MODES: readonly { readonly id: MenuMode; readonly available: boolean }[] = [
  { id: 'freeGame', available: true },
  { id: 'battle', available: true },
  { id: 'duplicate', available: true },
];

export function isAvailable(mode: MenuMode): mode is ModeName {
  return MODES.some((m) => m.id === mode && m.available);
}

/** Whether the mode is played against a bot, so an opponent is chosen. */
export function againstBot(mode: ModeName): mode is 'battle' | 'duplicate' {
  return mode !== 'freeGame';
}

/** The name the `i`th person plays under: as typed, trimmed and cut to NAME_MAX; empty, "Player i+1". */
export function nameOf(setup: Setup, i: 0 | 1): string {
  return setup.names[i].trim().slice(0, NAME_MAX).trim() || t('player.default', { n: i + 1 });
}

export function lineUpOf(setup: Setup): LineUp {
  if (againstBot(setup.mode)) return { mode: setup.mode, seats: [{ kind: 'person' }, { kind: 'bot', id: setup.opponent }] };
  if (setup.players === 'solo') return { mode: 'freeGame', seats: [{ kind: 'person' }] };
  return { mode: 'freeGame', seats: [{ kind: 'person', name: nameOf(setup, 0) }, { kind: 'person', name: nameOf(setup, 1) }] };
}
