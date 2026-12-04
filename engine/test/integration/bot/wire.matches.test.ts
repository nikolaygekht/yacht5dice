// Whole matches through the wire — seconds, not milliseconds; left out of mutation runs (D-013).
// The reference is the direct path, BotTurnController.step — the one the simulator calibrated
// (step 009): whatever the bot reads — its card, the opponents', the bonuses, the mood, the streams —
// must cross the wire whole, or a decision somewhere in a match comes out otherwise.
import { describe, expect, it } from 'vitest';
import { Answerer } from '../../../src/bot/Answerer';
import { Bot } from '../../../src/bot/Bot';
import { BotTurnController, type BotStep } from '../../../src/bot/BotTurnController';
import { classicTables } from '../../../src/bot/data/classic';
import { colorTables } from '../../../src/bot/data/color';
import type { Profile } from '../../../src/bot/profile';
import { roster, tema } from '../../../src/bot/roster';
import { moodSeed, moodStream } from '../../../src/bot/streams';
import { tablesFromData, type TableData } from '../../../src/bot/tables';
import { decodeDecision, encodeRequest } from '../../../src/bot/wire';
import { Match, type TurnPosition } from '../../../src/match/Match';
import { freeGame } from '../../../src/match/modes';
import { TurnController } from '../../../src/match/TurnController';
import { classicRules, colorRules, type RulesConfig } from '../../../src/rules/config';
import { posted } from '../../support/posted';

/** `profile` in seat 0 against Timmy in seat 1, each step played by `turn`. */
function playMatch(rules: RulesConfig, profile: Profile, seed: number, turn: (bots: BotTurnController, seat: number, who: Profile) => BotStep): BotStep[] {
  const match = new Match({ rules, mode: freeGame, lineUp: ['bot', 'bot'], seed });
  const bots = new BotTurnController(match, new TurnController(match));
  const lineUp = [profile, tema];
  const steps: BotStep[] = [];
  while (!match.isOver) {
    const seat = (match.current as TurnPosition).seat;
    steps.push(turn(bots, seat, lineUp[seat] as Profile));
  }
  return steps;
}

function direct(rules: RulesConfig, data: TableData, profile: Profile, seed: number): BotStep[] {
  const tables = tablesFromData(rules, data);
  const bots = [profile, tema].map((p, seat) => new Bot(p, rules, tables, moodStream(seed, seat)));
  return playMatch(rules, profile, seed, (controller, seat) => controller.step(bots[seat] as Bot));
}

function throughWire(rules: RulesConfig, profile: Profile, seed: number): BotStep[] {
  const answerer = new Answerer();
  return playMatch(rules, profile, seed, (controller, seat, who) => {
    const q = controller.question();
    if (!q) return controller.apply(null);
    const request = posted(encodeRequest(q, who.id, moodSeed(seed, seat)));
    return controller.apply(decodeDecision(posted(answerer.answer(request)), request));
  });
}

describe('the wire loses nothing the bot reads: whole matches decide as the direct path does (011)', { timeout: 120_000 }, () => {
  const cases = [
    ...[2026, 20261203].flatMap((seed) => roster.map((p) => ['classic', p, seed, classicRules, classicTables] as const)),
    ...roster.map((p) => ['color', p, 2026, colorRules, colorTables] as const),
  ];
  it.each(cases.map((c) => [`${c[1].id} against Timmy, ${c[0]}, seed ${c[2]}`, c] as const))('%s', (_name, [, profile, seed, rules, data]) => {
    const wire = throughWire(rules, profile, seed);
    expect(wire).toEqual(direct(rules, data, profile, seed));
    expect(wire.filter((s) => s.kind === 'scored')).toHaveLength(2 * rules.boxes.length);
  });
});
