// Test support: a bot match — `profile` against Timmy — played step by step, every decision either
// made directly (BotTurnController.step, the path the simulator calibrated) or asked of a Decider
// through the wire. The two must give the same steps.
import {
  Bot,
  BotTurnController,
  Match,
  TurnController,
  encodeRequest,
  freeGame,
  moodSeed,
  moodStream,
  tablesFromData,
  tema,
  type BotStep,
  type Profile,
  type RulesConfig,
  type TableData,
  type TurnPosition,
} from '@yacht/engine';
import type { Decider } from '../../src/bot/Decider';

function setUp(rules: RulesConfig, seed: number) {
  const match = new Match({ rules, mode: freeGame, lineUp: ['bot', 'bot'], seed });
  return { match, bots: new BotTurnController(match, new TurnController(match)) };
}

export function directSteps(rules: RulesConfig, data: TableData, profile: Profile, seed: number): BotStep[] {
  const { match, bots } = setUp(rules, seed);
  const tables = tablesFromData(rules, data);
  const lineUp = [profile, tema].map((p, seat) => new Bot(p, rules, tables, moodStream(seed, seat)));
  const steps: BotStep[] = [];
  while (!match.isOver) steps.push(bots.step(lineUp[(match.current as TurnPosition).seat] as Bot));
  return steps;
}

export async function decidedSteps(rules: RulesConfig, profile: Profile, seed: number, decider: Decider): Promise<BotStep[]> {
  const { match, bots } = setUp(rules, seed);
  const lineUp = [profile, tema];
  const steps: BotStep[] = [];
  while (!match.isOver) {
    const seat = (match.current as TurnPosition).seat;
    const q = bots.question();
    const request = q && encodeRequest(q, (lineUp[seat] as Profile).id, moodSeed(seed, seat));
    steps.push(bots.apply(request && (await decider.decide(request))));
  }
  return steps;
}
