// A session started from a kept match's actions (D-047): the same screen as the session they were
// taken from, and — taken in the middle of a bot's turn — the bot plays on as it would have, its
// card the engine's for the same seed and moves played unbroken (layer 2).
import { describe, expect, it } from 'vitest';
import {
  Bot,
  BotTurnController,
  Match,
  ScoringController,
  TurnController,
  classicRules,
  classicTables,
  moodStream,
  tablesFromData,
  type DiceSet,
  type ScoreOption,
  type Scorecard,
} from '@yacht/engine';
import { LocalDecider } from '../../../src/bot/LocalDecider';
import { modeRules, profileOf, type LineUp } from '../../../src/match/lineUp';
import { MatchSession } from '../../../src/match/MatchSession';
import type { Pace } from '../../../src/match/Pace';
import { parseRecord, type Act } from '../../../src/save/record';
import { DEFAULT_SETUP } from '../../../src/menu/setup';
import { ManualPace, instantPace, settle } from '../../support/paces';

const lineUp = (mode: 'battle' | 'duplicate'): LineUp => ({ mode, seats: [{ kind: 'person' }, { kind: 'bot', id: 'margo' }] });

function start(mode: 'battle' | 'duplicate', seed: number, pace: Pace, acts?: readonly Act[]): MatchSession {
  return new MatchSession({ rules: 'classic', lineUp: lineUp(mode), debug: false, seed, seeds: () => seed + 1, decider: new LocalDecider(), pace, ...(acts ? { acts } : {}) });
}

/** The person's fixed policy: roll once, write the first box open. */
function personPlays(s: MatchSession): void {
  s.run({ kind: 'roll' });
  const open = s.view.sections.flatMap((x) => x.boxes).find((b) => b.state.kind === 'open');
  if (!open) throw new Error('no open box');
  s.run({ kind: 'write', box: open.box });
}

/** The same match played by the engine directly, unbroken: the person's policy, Margo's Bot.step. */
function direct(mode: 'battle' | 'duplicate', seed: number): Scorecard[] {
  const match = new Match({ rules: classicRules, mode: modeRules(mode), lineUp: ['human', 'bot'], seed });
  const turns = new TurnController(match);
  const bots = new BotTurnController(match, turns);
  const bot = new Bot(profileOf('margo'), classicRules, tablesFromData(classicRules, classicTables), moodStream(seed, 1));
  const scoring = new ScoringController(classicRules);
  while (!match.isOver) {
    const roll = turns.begin();
    roll.roll();
    turns.finish((scoring.options((roll.dice as DiceSet).values, match.seats[0]?.card as Scorecard)[0] as ScoreOption).box);
    while (!match.isOver && match.onTurn.kind === 'bot') bots.step(bot);
  }
  return match.seats.map((s) => s.card);
}

const scores = (s: MatchSession) => s.view.sections.flatMap((x) => x.boxes).map((b) => [b.box, b.bySeat]);

describe('a session from a kept match (D-047)', { timeout: 60_000 }, () => {
  it.each(['battle', 'duplicate'] as const)('%s: after any whole turn, the same screen as the session it was taken from', async (mode) => {
    const seed = 20261213;
    const s = start(mode, seed, instantPace);
    for (let turn = 1; turn <= 6; turn += 1) {
      personPlays(s);
      await s.idle();
      if (turn % 2 === 0) {
        const kept = start(mode, seed, instantPace, s.acts);
        await kept.idle();
        expect(kept.view).toEqual(s.view);
        expect(kept.acts).toEqual(s.acts);
      }
    }
    s.run({ kind: 'roll' }); // mid-turn: the dice on the table too
    expect(start(mode, seed, instantPace, s.acts).view).toEqual(s.view);
  });

  it.each(['battle', 'duplicate'] as const)('%s: kept in Margo’s turn, she plays on as unbroken — her card and the person’s the engine’s', async (mode) => {
    const seed = 20261214;
    const pace = new ManualPace();
    const s = start(mode, seed, pace);
    personPlays(s); // round 1, then Margo's turn, a beat at a time
    for (let beat = 0; beat < 2; beat += 1) {
      await settle();
      pace.beat();
    }
    await settle();
    expect(s.view.bot).not.toBeNull(); // in her turn
    const acts = [...s.acts];
    s.close();

    const kept = start(mode, seed, instantPace, acts);
    await kept.idle();
    while (!kept.view.isOver) {
      personPlays(kept);
      await kept.idle();
    }
    const cards = direct(mode, seed);
    expect(scores(kept)).toEqual(classicRules.boxes.map((b) => [b, [cards[0]?.score(b), cards[1]?.score(b)]]));
  });

  // step 029: what the session records is what storage takes back, the bot's rolls included; and
  // Play again in the bot's turn leaves nothing of it
  it('the bot’s rolls are recorded as rolls: the record reads back whole from storage', async () => {
    const s = start('battle', 20261213, instantPace);
    personPlays(s);
    await s.idle();
    const bots = s.acts.slice(2); // after the person's roll and write
    expect(bots.filter((a) => a.kind === 'roll').length).toBeGreaterThan(0);
    const setup = { ...DEFAULT_SETUP, mode: 'battle', opponent: 'margo' } as const;
    expect(parseRecord(JSON.parse(JSON.stringify({ format: 1, setup, seed: 20261213, acts: s.acts })))?.acts).toEqual(s.acts);
  });

  it('Play again in the bot’s turn: its turn stops, the new match starts clean', async () => {
    const pace = new ManualPace();
    const s = start('battle', 20261213, pace);
    personPlays(s);
    await settle();
    pace.beat(); // the bot's first roll
    await settle();
    expect(s.view.bot).not.toBeNull();
    s.run({ kind: 'again' });
    for (let beat = 0; beat < 6; beat += 1) {
      pace.beat();
      await settle();
    }
    expect(s.view.bot).toBeNull();
    expect(s.acts).toEqual([]);
    expect(s.view.seats.every((seat) => seat.totals.grand === 0)).toBe(true);
  });

  it('actions the match refuses: the session is not made', () => {
    expect(() => start('battle', 1, instantPace, [{ kind: 'write', box: 'chance' }])).toThrow();
  });
});
