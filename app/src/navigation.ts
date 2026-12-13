// Entity (rule): which screen is shown and the moves between them (D-041) — the main menu; the new
// game, in one screen on full screen and two steps on a phone (P-4: mode and rules, then the
// opponent), its Start asking first while a match is kept (D-047); the match — a new one, or the kept
// one continued — left without a question, since it is kept (D-047); the high scores, cleared after a
// question (D-048); the opponents, one shown at a time, a new game started from one (D-050). A move
// that does not apply where one is changes nothing. Settings, each clearing asked first (D-051); the
// rules, one set at a time (D-052). The match itself is the session's; this knows only that one is played.
import { DEFAULT_SETUP, NAME_MAX, againstBot, isAvailable, type MenuMode, type Players, type Setup } from './menu/setup';
import { OPPONENTS, type OpponentId } from './match/lineUp';
import type { RulesName } from './launch';
import type { MatchRecord } from './save/record';

/** The phone's step of the new game; on full screen both show and the step does not matter. */
export type NewGameStep = 'modeRules' | 'opponent';

export type Screen =
  | { readonly kind: 'menu' }
  | { readonly kind: 'newGame'; readonly step: NewGameStep; readonly setup: Setup; /** Start asked first: a match is kept (D-047). */ readonly asking: boolean }
  | { readonly kind: 'match'; readonly setup: Setup; /** The kept match it continues; null for a new one. */ readonly from: MatchRecord | null }
  | { readonly kind: 'scores'; /** Clear asked first (D-048). */ readonly asking: boolean }
  | { readonly kind: 'opponents'; /** The one whose card is shown (D-050). */ readonly shown: OpponentId }
  | { readonly kind: 'settings'; /** The clearing asked first (D-051); none while none is. */ readonly asking: Clearing | null }
  | { readonly kind: 'rules'; /** The rule set shown (D-052). */ readonly rules: RulesName };

/** What Settings can clear (D-051). */
export type Clearing = 'scores' | 'results' | 'match';

export const MENU: Screen = { kind: 'menu' };

/** From the menu: the new game on its defaults, or a Battle against the opponent chosen there. */
export function newGame(screen: Screen, opponent: OpponentId | null = null): Screen {
  if (screen.kind !== 'menu') return screen;
  const setup = opponent === null ? DEFAULT_SETUP : { ...DEFAULT_SETUP, mode: 'battle' as const, opponent };
  return { kind: 'newGame', step: 'modeRules', setup, asking: false };
}

/** From the menu: the kept match, continued (D-047). */
export function continueMatch(screen: Screen, kept: MatchRecord): Screen {
  return screen.kind === 'menu' ? { kind: 'match', setup: kept.setup, from: kept } : screen;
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

/** From the menu: the opponents, the first of the roster shown (D-050). */
export function opponents(screen: Screen): Screen {
  return screen.kind === 'menu' ? { kind: 'opponents', shown: OPPONENTS[0] } : screen;
}

export function showOpponent(screen: Screen, shown: OpponentId): Screen {
  return screen.kind === 'opponents' ? { kind: 'opponents', shown } : screen;
}

/** Battle → or Duplicate → on the card: the new game on that mode, against the one shown. */
export function playOpponent(screen: Screen, mode: 'battle' | 'duplicate'): Screen {
  if (screen.kind !== 'opponents') return screen;
  return { kind: 'newGame', step: 'modeRules', setup: { ...DEFAULT_SETUP, mode, opponent: screen.shown }, asking: false };
}

/** From the menu: the rules, Classic first (D-052). */
export function rulesScreen(screen: Screen): Screen {
  return screen.kind === 'menu' ? { kind: 'rules', rules: 'classic' } : screen;
}

/** The switch: the other rule set. */
export function showRules(screen: Screen, rules: RulesName): Screen {
  return screen.kind === 'rules' ? { kind: 'rules', rules } : screen;
}

/** From the menu: Settings (D-051). */
export function settings(screen: Screen): Screen {
  return screen.kind === 'menu' ? { kind: 'settings', asking: null } : screen;
}

/** A clearing asked about first. */
export function askSettings(screen: Screen, what: Clearing): Screen {
  return screen.kind === 'settings' ? { kind: 'settings', asking: what } : screen;
}

/** The question answered — Clear (the book's to do) or Cancel, or Esc: Settings again. */
export function answerSettings(screen: Screen): Screen {
  return screen.kind === 'settings' && screen.asking !== null ? { kind: 'settings', asking: null } : screen;
}

/** From the menu: the high scores (D-048). */
export function highScores(screen: Screen): Screen {
  return screen.kind === 'menu' ? { kind: 'scores', asking: false } : screen;
}

/** Clear high scores: the question first. */
export function askClear(screen: Screen): Screen {
  return screen.kind === 'scores' ? { kind: 'scores', asking: true } : screen;
}

/** The question answered — Clear (the table's to empty) or Cancel, or Esc: the high scores again. */
export function answerClear(screen: Screen): Screen {
  return screen.kind === 'scores' && screen.asking ? { kind: 'scores', asking: false } : screen;
}

/** Back one step of the new game, or from it — or from the high scores or the opponents — to the menu. */
export function back(screen: Screen): Screen {
  if (screen.kind === 'scores' || screen.kind === 'opponents' || screen.kind === 'settings' || screen.kind === 'rules') return MENU;
  if (screen.kind !== 'newGame') return screen;
  return screen.step === 'opponent' ? { ...screen, step: 'modeRules' } : MENU;
}

/** Start: the match — or, while a match is kept, the question first (D-047). */
export function start(screen: Screen, kept: boolean): Screen {
  if (screen.kind !== 'newGame') return screen;
  if (kept && !screen.asking) return { ...screen, asking: true };
  return { kind: 'match', setup: screen.setup, from: null };
}

/** The question's Cancel, or Esc: back to the new game, the kept match kept. */
export function cancelStart(screen: Screen): Screen {
  return screen.kind === 'newGame' && screen.asking ? { ...screen, asking: false } : screen;
}

/** The match started straight from the address (D-041). */
export function matchOf(setup: Setup): Screen {
  return { kind: 'match', setup, from: null };
}

/** Menu from the match: straight back — the match is kept (D-047). */
export function menu(screen: Screen): Screen {
  return screen.kind === 'match' ? MENU : screen;
}
