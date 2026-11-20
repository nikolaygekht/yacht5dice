// Test harness (R8, BUILD-PLAN §3.2): fixed matches with every layer of the bots' randomness on —
// each profile against Timmy (horizon 0: cheap to play, his quirks too), Classic and Color — every
// decision written out exactly. Bundled
// with the engine at test time and run in Node, Chromium and WebKit; nothing here ships.
import {
  Bot,
  BotTurnController,
  classicRules,
  classicTables,
  colorRules,
  colorTables,
  freeGame,
  Match,
  moodStream,
  roster,
  tablesFromData,
  tema,
  TurnController,
  type TurnPosition,
} from '../../engine/src/index';

export function replay(seed: number): string {
  const lines: string[] = [];
  for (const [rules, data] of [
    [classicRules, classicTables],
    [colorRules, colorTables],
  ] as const) {
    const tables = tablesFromData(rules, data);
    for (const profile of roster) {
      const bots = [profile, tema].map((p, seat) => new Bot(p, rules, tables, moodStream(seed, seat)));
      const match = new Match({ rules, mode: freeGame, lineUp: ['bot', 'bot'], seed });
      const controller = new BotTurnController(match, new TurnController(match));
      while (!match.isOver) {
        const seat = (match.current as TurnPosition).seat;
        const step = controller.step(bots[seat] as Bot);
        // numbers as JSON writes them: the shortest exact form, the same in every engine
        if (step.decision) lines.push(JSON.stringify([seat, step.decision.action, step.decision.value, step.decision.randomness]));
      }
      lines.push(`${profile.id} ${match.seats.map((s) => s.card.totals.grand).join(' ')}`);
    }
  }
  return lines.join('\n');
}
