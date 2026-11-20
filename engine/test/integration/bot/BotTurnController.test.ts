import { describe, expect, it } from 'vitest';
import { BotTurnController, type BotStep } from '../../../src/bot/BotTurnController';
import { viewFor } from '../../../src/bot/BotView';
import { decisionStreams } from '../../../src/bot/streams';
import { magistr, tema } from '../../../src/bot/roster';
import { Match } from '../../../src/match/Match';
import { battle, freeGame } from '../../../src/match/modes';
import { TurnController } from '../../../src/match/TurnController';
import { classicRules } from '../../../src/rules/config';
import { botFor, play } from '../../support/play';
import { violation } from '../../support/violation';

describe('BotTurnController — one action per step', () => {
  it('first a roll with nothing decided, then holds and rolls, then a box', () => {
    const match = new Match({ rules: classicRules, mode: freeGame, lineUp: ['bot'], seed: 7 });
    const turns = new TurnController(match);
    const bots = new BotTurnController(match, turns);
    const bot = botFor(magistr, classicRules);
    const first = bots.step(bot);
    expect(first.kind).toBe('rolled');
    expect(first.decision).toBe(null);
    expect(turns.turn?.rollsUsed).toBe(1);
    const steps: BotStep[] = [];
    let s: BotStep;
    do {
      s = bots.step(bot);
      steps.push(s);
    } while (s.kind !== 'scored');
    for (const r of steps.slice(0, -1)) {
      expect(r.kind).toBe('rolled');
      expect(r.decision?.action.kind).toBe('hold');
    }
    expect(turns.turn).toBe(null);
    expect(match.current).toEqual({ round: 2, seat: 0 });
    expect(match.seats[0]?.card.filled).toBe(1);
  });

  it('holds exactly the dice it decided, and rolls the rest', () => {
    const match = new Match({ rules: classicRules, mode: freeGame, lineUp: ['bot'], seed: 11 });
    const turns = new TurnController(match);
    const bots = new BotTurnController(match, turns);
    const bot = botFor(magistr, classicRules);
    for (let n = 0; n < 40 && !match.isOver; n++) {
      const rolls = turns.turn;
      const before = rolls?.dice?.values;
      const s = bots.step(bot);
      if (s.kind === 'rolled' && s.decision?.action.kind === 'hold' && before) {
        const mask = s.decision.action.mask;
        for (let i = 0; i < 5; i++) {
          expect(rolls?.dice?.get(i as 0).held).toBe(((mask >> i) & 1) === 1);
          if ((mask >> i) & 1) expect(s.dice[i]).toEqual(before[i]);
        }
      }
    }
  });

  it('refuses a person’s turn, and any step after the end', () => {
    const match = new Match({ rules: classicRules, mode: battle, lineUp: ['human', 'bot'], seed: 1 });
    const bots = new BotTurnController(match, new TurnController(match));
    expect(violation(() => bots.step(botFor(magistr, classicRules)))).toBe('notBot');
    expect(match.current).toEqual({ round: 1, seat: 0 });
    const { match: over } = play(classicRules, freeGame, ['bot'], 3, botFor(tema, classicRules));
    const after = new BotTurnController(over, new TurnController(over));
    expect(violation(() => after.step(botFor(tema, classicRules)))).toBe('matchOver');
  });
});

describe('B9 — determinism', { timeout: 60_000 }, () => {
  it('the same view gives the same decision', () => {
    const match = new Match({ rules: classicRules, mode: freeGame, lineUp: ['bot'], seed: 5 });
    const turns = new TurnController(match);
    const rolls = turns.begin();
    rolls.roll();
    const view = viewFor(match, rolls);
    const bot = botFor(magistr, classicRules);
    expect(bot.decide(view)).toEqual(bot.decide(view));
    expect(botFor(magistr, classicRules).decide(view)).toEqual(bot.decide(view));
  });
});

describe('R3 — the controller hands the bot its streams, never the seed (§8.7)', () => {
  it('each decision gets the choice and quirk streams of its seat, round and rolls used', () => {
    const match = new Match({ rules: classicRules, mode: freeGame, lineUp: ['bot'], seed: 31 });
    const turns = new TurnController(match);
    const bots = new BotTurnController(match, turns);
    const bot = botFor(magistr, classicRules);
    const seen: { keys: string[]; first: number; rollsUsed: number }[] = [];
    const decide = bot.decide.bind(bot);
    bot.decide = (view, streams) => {
      seen.push({ keys: Object.keys(streams ?? {}).sort(), first: streams?.choice.nextUint32() ?? -1, rollsUsed: view.rollsUsed });
      return decide(view, streams);
    };
    bots.step(bot); // the first roll: nothing to decide
    bots.step(bot);
    expect(seen).toHaveLength(1);
    expect(seen[0]?.keys).toEqual(['choice', 'quirk']);
    // the very stream decisionStreams(seed, seat 0, round 1, rolls used 1) gives
    expect(seen[0]?.first).toBe(decisionStreams(31, 0, 1, 1).choice.nextUint32());
  });
});
