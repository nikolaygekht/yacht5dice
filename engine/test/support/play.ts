// Test support: whole matches with bots in them, played through the real controllers.
import { expect } from 'vitest';
import { Bot } from '../../src/bot/Bot';
import { BotTurnController, type BotStep } from '../../src/bot/BotTurnController';
import type { Profile } from '../../src/bot/profile';
import { startingTables } from '../../src/bot/tables';
import { Match, type TurnPosition } from '../../src/match/Match';
import type { ModeRules, SeatKind } from '../../src/match/modes';
import { TurnController } from '../../src/match/TurnController';
import type { RulesConfig } from '../../src/rules/config';
import { legalBoxes } from '../../src/scoring/scoring';
import { ScoringController } from '../../src/scoring/ScoringController';
import { text } from './dice';

/** A step as text: what the bot rolled, held and scored. */
const show = (s: BotStep) =>
  s.kind === 'rolled'
    ? `rolled ${s.dice.map(text).join(' ')}${s.decision ? ` after holding ${s.decision.action.kind === 'hold' ? s.decision.action.mask : '?'}` : ''}`
    : `scored ${s.box} (${s.decision.value.toFixed(6)})`;

/** The person's way to play: one roll, then a box chosen among the legal ones — maybe by round. */
export type Person = (legal: readonly string[], round: number) => string;
export const firstBox: Person = (legal) => legal[0] ?? '';
export const lastBox: Person = (legal) => legal[legal.length - 1] ?? '';

/**
 * Plays a whole match: bots by `bot.step`, the person by `person`. Checks, before each box is
 * scored, that it is legal for the dice on the table. Returns the bot's steps, as text.
 */
export function play(rules: RulesConfig, mode: ModeRules, lineUp: SeatKind[], seed: number, bot: Bot, person: Person = firstBox) {
  const match = new Match({ rules, mode, lineUp, seed });
  const turns = new TurnController(match);
  const bots = new BotTurnController(match, turns);
  const scoring = new ScoringController(rules);
  const steps: string[] = [];
  while (!match.isOver) {
    if (match.onTurn.kind === 'human') {
      const rolls = turns.begin();
      rolls.roll();
      const dice = rolls.dice?.values;
      if (!dice) throw new Error('no dice');
      const round = (match.current as TurnPosition).round;
      turns.finish(person(scoring.options(dice, match.onTurn.card).map((o) => o.box), round) as never);
      continue;
    }
    let rolled = 0;
    for (;;) {
      const open = turns.turn;
      const before = open?.dice ? legalBoxes(open.dice.values, match.onTurn.card, rules) : null;
      const s = bots.step(bot);
      steps.push(show(s));
      if (s.kind === 'scored') {
        expect(before).toContain(s.box);
        break;
      }
      rolled++;
      expect(rolled).toBeLessThanOrEqual(3);
    }
  }
  return { match, steps };
}

const tables = (rules: RulesConfig) => startingTables(rules);
export const botFor = (profile: Profile, rules: RulesConfig) => new Bot(profile, rules, tables(rules));
