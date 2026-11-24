// Entity (rule): what the page was opened with — the rules and, for a known match, the seed
// (?rules=color&seed=12345). Parsed once, here, at the edge; anything it does not recognise falls
// back to Classic and to a seed from the seed source (DESIGN.md, step 010). The menus (step 012)
// will choose the rules instead.
import { classicRules, colorRules, type RulesConfig } from '@yacht/engine';

export type RulesName = 'classic' | 'color';

export interface Launch {
  readonly rules: RulesName;
  /** An integer in 0 … 2³² − 1, or null when none was asked for. */
  readonly seed: number | null;
}

const RULES: Record<RulesName, RulesConfig> = { classic: classicRules, color: colorRules };
const MAX_SEED = 0xffff_ffff;

export function rulesConfig(name: RulesName): RulesConfig {
  return RULES[name];
}

export function parseLaunch(query: string): Launch {
  const params = new URLSearchParams(query);
  return { rules: parseRules(params.get('rules')), seed: parseSeed(params.get('seed')) };
}

function parseRules(value: string | null): RulesName {
  return value === 'color' ? 'color' : 'classic';
}

function parseSeed(value: string | null): number | null {
  if (value === null || !/^\d{1,10}$/.test(value)) return null;
  const seed = Number(value);
  return seed <= MAX_SEED ? seed : null;
}
