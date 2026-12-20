import { describe, expect, it } from 'vitest';
import { BotTurnController, type BotStep } from '../../../src/bot/BotTurnController';
import { viewFor } from '../../../src/bot/BotView';
import type { Action, Decision } from '../../../src/bot/Decision';
import type { Roll } from '../../../src/dice/Die';
import { decisionSeeds, decisionStreams, streamsFrom } from '../../../src/bot/streams';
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
    expect(first.decision).toBeNull();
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
    expect(turns.turn).toBeNull();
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

describe('BotTurnController — the turn as question and answer (011, D-029)', () => {
  const start = (seed: number) => {
    const match = new Match({ rules: classicRules, mode: freeGame, lineUp: ['bot'], seed });
    const turns = new TurnController(match);
    return { match, turns, bots: new BotTurnController(match, turns) };
  };

  it('no question before the first roll; the answer null rolls first', () => {
    const { turns, bots } = start(7);
    expect(bots.question()).toBeNull();
    const first = bots.apply(null);
    expect(first.kind).toBe('rolled');
    expect(first.decision).toBeNull();
    expect(turns.turn?.rollsUsed).toBe(1);
  });

  it('after a roll, the question is the bot’s view and its decision’s seeds — no match seed', () => {
    const { match, turns, bots } = start(7);
    const rolled = diceOf(bots.apply(null));
    const q = bots.question();
    expect(q?.view.dice).toEqual(rolled);
    expect(q?.view.rollsUsed).toBe(1);
    expect(q?.view.card).toBe(match.seats[0]?.card);
    expect(q?.seeds).toEqual(decisionSeeds(7, 0, 1, 1));
    expect(Object.keys(q ?? {}).sort()).toEqual(['seeds', 'view']);
    expect(turns.turn?.rollsUsed).toBe(1); // asking changes nothing
  });

  it('a hold holds exactly its mask and rolls the rest', () => {
    const { turns, bots } = start(7);
    const before = diceOf(bots.apply(null));
    const step = bots.apply(decision({ kind: 'hold', mask: 0b10101 }));
    expect(step.kind).toBe('rolled');
    expect(turns.turn?.rollsUsed).toBe(2);
    for (const i of [0, 2, 4] as const) {
      expect(turns.turn?.dice?.get(i).held).toBe(true);
      expect(step.kind === 'rolled' && step.dice[i]).toEqual(before[i]);
    }
    for (const i of [1, 3] as const) expect(turns.turn?.dice?.get(i).held).toBe(false);
  });

  it('a score writes the box and ends the turn', () => {
    const { match, turns, bots } = start(7);
    bots.apply(null);
    const step = bots.apply(decision({ kind: 'score', box: 'chance' }));
    expect(step).toMatchObject({ kind: 'scored', box: 'chance' });
    expect(match.seats[0]?.card.score('chance')).not.toBeNull();
    // the turn's result, the engine's (step 019)
    expect(step.kind === 'scored' && step.result).toEqual({ round: 1, seat: 0, box: 'chance', score: match.seats[0]?.card.score('chance') });
    expect(turns.turn).toBeNull();
    expect(match.current).toEqual({ round: 2, seat: 0 });
  });

  it('refuses an answer out of turn: a decision before the first roll, the first roll twice, a person’s turn', () => {
    const { bots } = start(7);
    expect(violation(() => bots.apply(decision({ kind: 'score', box: 'chance' })))).toBe('notRolled');
    expect(violation(() => bots.apply(decision({ kind: 'hold', mask: 0b00001 })))).toBe('notRolled'); // no dice to hold (step 029)
    bots.apply(null);
    expect(violation(() => bots.apply(null))).toBe('decisionDue');
    const battleMatch = new Match({ rules: classicRules, mode: battle, lineUp: ['human', 'bot'], seed: 1 });
    const other = new BotTurnController(battleMatch, new TurnController(battleMatch));
    expect(violation(() => other.question())).toBe('notBot');
    expect(violation(() => other.apply(null))).toBe('notBot');
  });

  it('refuses a hold after the third roll: the dice are locked (§2.3)', () => {
    const { turns, bots } = start(7);
    bots.apply(null);
    bots.apply(decision({ kind: 'hold', mask: 1 }));
    bots.apply(decision({ kind: 'hold', mask: 1 }));
    expect(turns.turn?.rollsUsed).toBe(3);
    expect(violation(() => bots.apply(decision({ kind: 'hold', mask: 3 })))).toBe('dieLocked');
  });

  it('a whole match by question and answer is the match step plays', () => {
    const bot = botFor(magistr, classicRules);
    const byStep = start(2026);
    const stepped: BotStep[] = [];
    while (!byStep.match.isOver) stepped.push(byStep.bots.step(bot));
    const byHalves = start(2026);
    const halved: BotStep[] = [];
    while (!byHalves.match.isOver) {
      const q = byHalves.bots.question();
      halved.push(byHalves.bots.apply(q && bot.decide(q.view, streamsFrom(q.seeds))));
    }
    expect(halved).toEqual(stepped);
    expect(halved.length).toBeGreaterThan(13);
  });
});

function diceOf(step: BotStep): Roll {
  if (step.kind !== 'rolled') throw new Error(`expected a roll, got ${step.kind}`);
  return step.dice;
}

function decision(action: Action): Decision {
  return {
    action,
    value: 0,
    alternatives: [],
    reason: { targetBoxes: [], bonusEffect: 0, tableEffect: 0 },
    randomness: { regret: 0 },
    mood: { risk: 0, bonusW: 0, boxW: {} },
  };
}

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
