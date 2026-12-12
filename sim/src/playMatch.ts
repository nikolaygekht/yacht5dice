// Controller: play one solo match of a profile (GAME-DESIGN §10.1–10.2) through the real controllers —
// `Match`, `TurnController`, `BotTurnController` — and return what the simulator keeps of it: the
// final scores, what it tells the tables (only when asked: a table run's, some 6 kB a Color match),
// and the time of each decision. Everything it takes and
// returns is plain data, so a worker thread can run it.
import {
  Bot,
  BotTurnController,
  classicRules,
  colorRules,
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
} from '@yacht/engine';
import { observe, snapshot, type Observations, type Snapshot } from './observe';

/** What every match of a run shares. */
export interface Job {
  readonly mode: RulesMode;
  readonly profile: Profile;
  /** The tables the bot reads; null — the rough starting ones. */
  readonly tables: TableData | null;
  readonly runSeed: number;
  /** Whether to observe the tables' cells: a table run does; a report or a check does not. */
  readonly observe: boolean;
}

export interface MatchResult {
  readonly index: number;
  /** By box, in the rules' scorecard order. */
  readonly scores: readonly number[];
  readonly upperBonus: number;
  readonly yachtBonus: number;
  readonly colorYachtBonus: number;
  readonly grand: number;
  /** What the match tells the tables; null when the job did not ask (`observe`). */
  readonly observations: Observations | null;
  /** One per decision the bot made, in milliseconds by `now`. */
  readonly decisionMs: readonly number[];
}

export const rulesOf = (mode: RulesMode) => (mode === 'color' ? colorRules : classicRules);

/** Match `index` of a run: its seed is the run's seed keyed by the index (`PURPOSE.simulation`). */
export function playMatch(job: Job, index: number, now: () => number): MatchResult {
  const rules = rulesOf(job.mode);
  const tables = job.tables ? tablesFromData(rules, job.tables) : startingTables(rules);
  const seed = deriveSeed(job.runSeed, PURPOSE.simulation, index);
  const bot = new Bot(job.profile, rules, tables, moodStream(seed, 0));
  const match = new Match({ rules, mode: freeGame, lineUp: ['bot'], seed });
  const bots = new BotTurnController(match, new TurnController(match));
  const card = match.onTurn.card;

  const snapshots: Snapshot[] = [];
  const decisionMs: number[] = [];
  while (!match.isOver) {
    const start = now();
    const step = bots.step(bot);
    if (step.decision) decisionMs.push(now() - start);
    if (job.observe && step.kind === 'scored') snapshots.push(snapshot(card, rules.boxes.length - card.filled));
  }
  const t = card.totals;
  return {
    index,
    scores: rules.boxes.map((box) => card.score(box) as number),
    upperBonus: t.upperBonus,
    yachtBonus: t.yachtBonus,
    colorYachtBonus: t.colorYachtBonus,
    grand: t.grand,
    observations: job.observe ? observe(rules, snapshots, card) : null,
    decisionMs,
  };
}
