// Entity (rule): what the page was opened with — the rules, for a known match the seed, an opponent
// for a Battle, and debugging (?rules=color&seed=12345&opponent=margo&debug). Parsed once, here, at
// the edge; anything it does not recognise falls back to Classic, to a seed from the seed source, to
// the solo game (steps 010, 012). An address naming a match — `rules`, `seed` or `opponent` — opens
// it directly; any other opens the main menu, `debug` carried to every match started there (D-041).
// `mode=duplicate` with an opponent plays a Duplicate instead of a Battle (step 016).
import { classicRules, colorRules, type RulesConfig } from '@yacht/engine';
import { isOpponent, type OpponentId } from './match/lineUp';

export type RulesName = 'classic' | 'color';

export interface Launch {
  /** The main menu, or the match the address names. */
  readonly start: 'menu' | 'match';
  readonly rules: RulesName;
  /** An integer in 0 … 2³² − 1, or null when none was asked for. */
  readonly seed: number | null;
  /** A Battle against this bot; null — the solo Free game. */
  readonly opponent: OpponentId | null;
  /** With an opponent: a Duplicate rather than a Battle. */
  readonly duplicate: boolean;
  /** The bot's alternatives and quirk shown (D-033, D-035). */
  readonly debug: boolean;
}

const RULES: Record<RulesName, RulesConfig> = { classic: classicRules, color: colorRules };
const MAX_SEED = 0xffff_ffff;

export function rulesConfig(name: RulesName): RulesConfig {
  return RULES[name];
}

export function parseLaunch(query: string): Launch {
  const params = new URLSearchParams(query);
  const opponent = params.get('opponent');
  const names = ['rules', 'seed', 'opponent'].some((key) => params.has(key));
  return {
    start: names ? 'match' : 'menu',
    rules: parseRules(params.get('rules')),
    seed: parseSeed(params.get('seed')),
    opponent: opponent !== null && isOpponent(opponent) ? opponent : null,
    duplicate: params.get('mode') === 'duplicate',
    debug: params.has('debug'),
  };
}

function parseRules(value: string | null): RulesName {
  return value === 'color' ? 'color' : 'classic';
}

function parseSeed(value: string | null): number | null {
  if (value === null || !/^\d{1,10}$/.test(value)) return null;
  const seed = Number(value);
  return seed <= MAX_SEED ? seed : null;
}
