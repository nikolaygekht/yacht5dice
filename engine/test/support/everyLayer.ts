// Test support: every decision of every profile with every layer on — mood, layer 1, quirks, the
// standings — in duels against the Magister (who reads them) and against Timmy (horizon 0), Classic
// and Color; each decision written out in full (action, value, alternatives, reason, randomness), the
// match's moods and totals with them. One line a match: its name and a 64-bit digest of its decisions,
// so the snapshot (step 018, data/everyLayer.ts) names the match that moved without holding megabytes.
// The digest is our own (two FNV-1a passes): the engine's tests have no Node API (`types: []`).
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
  moodStream,
  roster,
  tablesFromData,
  tema,
  type Decision,
  type TurnPosition,
} from '../../src';

const MODES = [
  ['classic', classicRules, classicTables],
  ['color', colorRules, colorTables],
] as const;
const SEEDS = [1, 2] as const;

/** Two 32-bit FNV-1a hashes of the text's UTF-16 units, from two offsets: 16 hex digits. */
function digestOf(text: string): string {
  let a = 0x811c9dc5;
  let b = 0x01000193 ^ 0x5bd1e995;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x01000193) ^ (b >>> 13);
  }
  return [a, b].map((h) => (h >>> 0).toString(16).padStart(8, '0')).join('');
}

const full = (seat: number, d: Decision): string =>
  JSON.stringify([seat, d.action, d.value, d.alternatives, d.reason, d.randomness]);

export function everyLayer(): string[] {
  const lines: string[] = [];
  for (const [mode, rules, data] of MODES) {
    const tables = tablesFromData(rules, data);
    for (const profile of roster) {
      for (const opponent of [magistr, tema]) {
        for (const seed of SEEDS) {
          const bots = [profile, opponent].map((p, seat) => new Bot(p, rules, tables, moodStream(seed, seat)));
          const match = new Match({ rules, mode: freeGame, lineUp: ['bot', 'bot'], seed });
          const controller = new BotTurnController(match, new TurnController(match));
          const decisions: string[] = [JSON.stringify(bots.map((b) => b.mood))];
          while (!match.isOver) {
            const seat = (match.current as TurnPosition).seat;
            const step = controller.step(bots[seat] as Bot);
            if (step.decision) decisions.push(full(seat, step.decision));
          }
          decisions.push(match.seats.map((s) => s.card.totals.grand).join(' '));
          const digest = digestOf(decisions.join('\n'));
          lines.push(`${mode} ${profile.id} v ${opponent.id} ${seed}: ${decisions.length - 2} decisions ${digest}`);
        }
      }
    }
  }
  return lines;
}
