// Controller: play one bot-against-bot match (GAME-DESIGN §10.2, D-016) — a Free game of two bot
// seats, each reading the other through the standings (§8.7). Who moves first alternates with the
// index: the second player sees the first's round, a small edge, so it is shared evenly.
import {
  Bot,
  BotTurnController,
  deriveSeed,
  freeGame,
  Match,
  moodStream,
  PURPOSE,
  startingTables,
  tablesFromData,
  TurnController,
  type Profile,
  type RulesMode,
  type TableData,
  type TurnPosition,
} from '@yacht/engine';
import { rulesOf } from './playMatch';

export interface DuelJob {
  readonly mode: RulesMode;
  /** A and B. */
  readonly profiles: readonly [Profile, Profile];
  readonly tables: TableData | null;
  readonly runSeed: number;
}

export interface DuelResult {
  readonly index: number;
  /** Which of A (0) and B (1) moved first. */
  readonly first: 0 | 1;
  /** A's and B's grand totals. */
  readonly grands: readonly [number, number];
}

export function playDuel(job: DuelJob, index: number): DuelResult {
  const rules = rulesOf(job.mode);
  const tables = job.tables ? tablesFromData(rules, job.tables) : startingTables(rules);
  const first = (index % 2) as 0 | 1;
  const seed = deriveSeed(job.runSeed, PURPOSE.simulation, index);
  // seat 0 is whoever moves first; each bot plays the match in its own mood
  const bySeat = [job.profiles[first], job.profiles[1 - first] as Profile].map((p, seat) => new Bot(p, rules, tables, moodStream(seed, seat)));
  const match = new Match({ rules, mode: freeGame, lineUp: ['bot', 'bot'], seed });
  const bots = new BotTurnController(match, new TurnController(match));
  while (!match.isOver) bots.step(bySeat[(match.current as TurnPosition).seat] as Bot);
  const grand = (seat: number) => (match.seats[seat] as (typeof match.seats)[number]).card.totals.grand;
  const grands: [number, number] = first === 0 ? [grand(0), grand(1)] : [grand(1), grand(0)];
  return { index, first, grands };
}
