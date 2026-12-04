// Test harness (R8, BUILD-PLAN §3.2; step 011): fixed matches with every layer of the bots'
// randomness on — each profile against Timmy (horizon 0: cheap to play, his quirks too), Classic and
// Color — every decision written out exactly. Played directly (replay: BotTurnController.step, the
// path the simulator calibrated) or with every decision asked of a Decider through the wire
// (replayVia) — in the page, a real Worker. Bundled with the engine at test time and run in Node,
// Chromium and WebKit; nothing here ships.
import {
  Bot,
  BotTurnController,
  classicRules,
  classicTables,
  colorRules,
  colorTables,
  encodeRequest,
  freeGame,
  Match,
  moodSeed,
  moodStream,
  roster,
  tablesFromData,
  tema,
  TurnController,
  type BotRequest,
  type BotStep,
  type Decision,
  type Profile,
  type TurnPosition,
} from '@yacht/engine';
import type { Decider } from '../../app/src/bot/Decider';
import { LocalDecider } from '../../app/src/bot/LocalDecider';
import { WorkerDecider } from '../../app/src/bot/WorkerDecider';

export interface Game {
  readonly rules: 'classic' | 'color';
  readonly profile: string;
}

const RULES = {
  classic: [classicRules, classicTables],
  color: [colorRules, colorTables],
} as const;

/** Every profile against Timmy, Classic then Color. */
export const ALL: readonly Game[] = (['classic', 'color'] as const).flatMap((rules) => roster.map((p) => ({ rules, profile: p.id })));

function profileOf(id: string): Profile {
  const profile = roster.find((p) => p.id === id);
  if (!profile) throw new Error(`no profile "${id}"`);
  return profile;
}

/** A line per decision — numbers as JSON writes them, the shortest exact form in every engine. */
function line(seat: number, step: BotStep): string | null {
  return step.decision ? JSON.stringify([seat, step.decision.action, step.decision.value, step.decision.randomness]) : null;
}

/** Plays one game with `turn` deciding each step; the decisions' lines, then the totals. */
async function play(seed: number, game: Game, turn: (bots: BotTurnController, seat: number, who: Profile) => BotStep | Promise<BotStep>): Promise<string[]> {
  const [rules] = RULES[game.rules];
  const profile = profileOf(game.profile);
  const match = new Match({ rules, mode: freeGame, lineUp: ['bot', 'bot'], seed });
  const bots = new BotTurnController(match, new TurnController(match));
  const lines: string[] = [];
  while (!match.isOver) {
    const seat = (match.current as TurnPosition).seat;
    const l = line(seat, await turn(bots, seat, seat === 0 ? profile : tema));
    if (l) lines.push(l);
  }
  lines.push(`${profile.id} ${match.seats.map((s) => s.card.totals.grand).join(' ')}`);
  return lines;
}

/** Every decision made here, by the engine directly. */
export function replay(seed: number, games: readonly Game[] = ALL): string {
  const lines: string[] = [];
  for (const game of games) {
    const [rules, data] = RULES[game.rules];
    const tables = tablesFromData(rules, data);
    const bots = [profileOf(game.profile), tema].map((p, seat) => new Bot(p, rules, tables, moodStream(seed, seat)));
    const match = new Match({ rules, mode: freeGame, lineUp: ['bot', 'bot'], seed });
    const controller = new BotTurnController(match, new TurnController(match));
    while (!match.isOver) {
      const seat = (match.current as TurnPosition).seat;
      const l = line(seat, controller.step(bots[seat] as Bot));
      if (l) lines.push(l);
    }
    lines.push(`${game.profile} ${match.seats.map((s) => s.card.totals.grand).join(' ')}`);
  }
  return lines.join('\n');
}

/** Every decision asked of `decider`, through the wire. */
export async function replayVia(seed: number, decider: Decider, games: readonly Game[] = ALL): Promise<string> {
  const lines: string[] = [];
  for (const game of games) {
    lines.push(
      ...(await play(seed, game, async (bots, seat, who) => {
        const q = bots.question();
        return bots.apply(q && (await decider.decide(encodeRequest(q, who.id, moodSeed(seed, seat)))));
      })),
    );
  }
  return lines.join('\n');
}

/** In a page: a WorkerDecider over a Worker running `code`, the page as its fallback — counting. */
export function workerDecider(code: string): { decider: Decider; fallbackAsked: () => number } {
  const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
  const local = new LocalDecider();
  let asked = 0;
  const fallback: Decider = {
    decide(request: BotRequest): Promise<Decision> {
      asked += 1;
      return local.decide(request);
    },
  };
  return { decider: new WorkerDecider(new Worker(url), fallback), fallbackAsked: () => asked };
}
