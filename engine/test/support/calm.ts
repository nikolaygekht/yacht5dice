// Test support: the decisions of a calm bot alone — no mood, no opponents, so λ is the profile's own;
// no streams, so no layer 1 and no quirk: the deterministic best, as the Magister's tables are
// computed (§10.1) — one line each, every field written out (step 013's λ = 0 snapshot,
// data/riskZero.ts).
import {
  Bot,
  BotTurnController,
  Match,
  TurnController,
  classicRules,
  classicTables,
  colorRules,
  colorTables,
  freeGame,
  magistr,
  margo,
  tablesFromData,
  type Decision,
  type Profile,
  type RulesConfig,
  type TableData,
} from '../../src';

const describeDecision = (d: Decision): string =>
  `${d.action.kind === 'hold' ? `hold ${d.action.mask}` : `score ${d.action.box}`} ${d.value} | ${d.alternatives
    .map((a) => `${a.action.kind === 'hold' ? `hold ${a.action.mask}` : `score ${a.action.box}`} ${a.value}`)
    .join(', ')} | ${d.reason.targetBoxes.join(',')}`;

/** Every decision of a calm bot alone, `matches` matches from `seed` on, one line each. */
export function calmDecisions(profile: Profile, rules: RulesConfig, data: TableData, seed: number, matches: number): string[] {
  const tables = tablesFromData(rules, data);
  const lines: string[] = [];
  for (let s = seed; s < seed + matches; s++) {
    const match = new Match({ rules, mode: freeGame, lineUp: ['bot'], seed: s });
    const bots = new BotTurnController(match, new TurnController(match));
    const bot = new Bot(profile, rules, tables); // no mood: λ is the profile's own, 0
    while (!match.isOver) {
      const q = bots.question();
      const step = bots.apply(q && bot.decide(q.view)); // no streams: the deterministic best
      if (step.decision) lines.push(`${profile.id} ${rules === colorRules ? 'color' : 'classic'} ${s}: ${describeDecision(step.decision)}`);
    }
  }
  return lines;
}

export const RISK_ZERO = (): string[] => [
  ...calmDecisions(magistr, classicRules, classicTables, 1, 3),
  ...calmDecisions(margo, classicRules, classicTables, 1, 3),
  ...calmDecisions(magistr, colorRules, colorTables, 1, 2),
  ...calmDecisions(margo, colorRules, colorTables, 1, 2),
];

