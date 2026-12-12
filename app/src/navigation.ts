// Entity (rule): which screen is shown and the moves between them (D-041) — the main menu; the new
// game, in one screen on full screen and two steps on a phone (P-4: mode and rules, then the
// opponent); the match, with the question asked before leaving it. A move that does not apply where
// one is changes nothing. The match itself is the session's; this knows only that one is played.
import { DEFAULT_SETUP, NAME_MAX, againstBot, isAvailable, type MenuMode, type Players, type Setup } from './menu/setup';
import type { OpponentId } from './match/lineUp';
import type { RulesName } from './launch';

/** The phone's step of the new game; on full screen both show and the step does not matter. */
export type NewGameStep = 'modeRules' | 'opponent';

export type Screen =
  | { readonly kind: 'menu' }
  | { readonly kind: 'newGame'; readonly step: NewGameStep; readonly setup: Setup }
  | { readonly kind: 'match'; readonly setup: Setup; readonly leaving: boolean };

export const MENU: Screen = { kind: 'menu' };

/** From the menu: the new game on its defaults, or a Battle against the opponent chosen there. */
export function newGame(screen: Screen, opponent: OpponentId | null = null): Screen {
  if (screen.kind !== 'menu') return screen;
  const setup = opponent === null ? DEFAULT_SETUP : { ...DEFAULT_SETUP, mode: 'battle' as const, opponent };
  return { kind: 'newGame', step: 'modeRules', setup };
}

export function chooseMode(screen: Screen, mode: MenuMode): Screen {
  if (screen.kind !== 'newGame' || !isAvailable(mode)) return screen;
  return { ...screen, setup: { ...screen.setup, mode } };
}

export function chooseRules(screen: Screen, rules: RulesName): Screen {
  return screen.kind === 'newGame' ? { ...screen, setup: { ...screen.setup, rules } } : screen;
}

export function chooseOpponent(screen: Screen, opponent: OpponentId): Screen {
  return screen.kind === 'newGame' ? { ...screen, setup: { ...screen.setup, opponent } } : screen;
}

export function choosePlayers(screen: Screen, players: Players): Screen {
  return screen.kind === 'newGame' ? { ...screen, setup: { ...screen.setup, players } } : screen;
}

/** The `i`th name as typed, cut to NAME_MAX (D-042). */
export function chooseName(screen: Screen, i: 0 | 1, name: string): Screen {
  if (screen.kind !== 'newGame') return screen;
  const names: [string, string] = [screen.setup.names[0], screen.setup.names[1]];
  names[i] = name.slice(0, NAME_MAX);
  return { ...screen, setup: { ...screen.setup, names } };
}

/** A phone's Next: from mode and rules to the opponent, for a Battle or a Duplicate. */
export function next(screen: Screen): Screen {
  if (screen.kind !== 'newGame' || screen.step !== 'modeRules' || !againstBot(screen.setup.mode)) return screen;
  return { ...screen, step: 'opponent' };
}

/** Back one step of the new game, or from it to the menu. */
export function back(screen: Screen): Screen {
  if (screen.kind !== 'newGame') return screen;
  return screen.step === 'opponent' ? { ...screen, step: 'modeRules' } : MENU;
}

export function start(screen: Screen): Screen {
  return screen.kind === 'newGame' ? { kind: 'match', setup: screen.setup, leaving: false } : screen;
}

/** The match started straight from the address (D-041). */
export function matchOf(setup: Setup): Screen {
  return { kind: 'match', setup, leaving: false };
}

/** Menu from the match: once it is over, straight back; before, the question first (D-041). */
export function menu(screen: Screen, over: boolean): Screen {
  if (screen.kind !== 'match') return screen;
  return over ? MENU : { ...screen, leaving: true };
}

export function stay(screen: Screen): Screen {
  return screen.kind === 'match' && screen.leaving ? { ...screen, leaving: false } : screen;
}

export function leave(screen: Screen): Screen {
  return screen.kind === 'match' && screen.leaving ? MENU : screen;
}
