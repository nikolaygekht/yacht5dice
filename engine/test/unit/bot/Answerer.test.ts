// The Answerer on a few decisions, not whole matches (step 029): the volume test,
// wire.matches.test.ts, is left out of mutation runs (D-013), and was the only one that reached it.
// The reference is the direct path — the profile's bot over the measured tables, its mood from the
// same seed — as there.
import { describe, expect, it } from 'vitest';
import { Answerer } from '../../../src/bot/Answerer';
import { Bot } from '../../../src/bot/Bot';
import { BotTurnController } from '../../../src/bot/BotTurnController';
import { classicTables } from '../../../src/bot/data/classic';
import { colorTables } from '../../../src/bot/data/color';
import type { Profile } from '../../../src/bot/profile';
import { margo, lekha } from '../../../src/bot/roster';
import { moodSeed, moodStream, streamsFrom } from '../../../src/bot/streams';
import { tablesFromData, type TableData } from '../../../src/bot/tables';
import { WireError, encodeRequest } from '../../../src/bot/wire';
import { Match } from '../../../src/match/Match';
import { freeGame } from '../../../src/match/modes';
import { TurnController } from '../../../src/match/TurnController';
import { classicRules, colorRules, type RulesConfig } from '../../../src/rules/config';
import { posted } from '../../support/posted';

/** The bot's question after the first roll of a match's first turn. */
function firstQuestion(rules: RulesConfig, seed: number) {
  const match = new Match({ rules, mode: freeGame, lineUp: ['bot'], seed });
  const bots = new BotTurnController(match, new TurnController(match));
  bots.apply(null);
  const q = bots.question();
  if (!q) throw new Error('the first roll is made: a question is due');
  return q;
}

describe('the Answerer answers a request as the profile’s bot decides (011)', () => {
  it.each<[string, RulesConfig, TableData, Profile]>([
    ['Margo, Classic', classicRules, classicTables, margo],
    ['Lenny, Color', colorRules, colorTables, lekha],
  ])('%s', (_name, rules, data, profile) => {
    const answerer = new Answerer();
    for (const seed of [1, 2026]) {
      const q = firstQuestion(rules, seed);
      const direct = new Bot(profile, rules, tablesFromData(rules, data), moodStream(seed, 0)).decide(q.view, streamsFrom(q.seeds));
      const request = posted(encodeRequest(q, profile.id, moodSeed(seed, 0)));
      expect(answerer.answer(request)).toEqual(direct);
      expect(answerer.answer(request)).toEqual(direct); // the tables kept change nothing
    }
  });

  it('refuses what is not a request', () => {
    expect(() => new Answerer().answer({ profile: 'margo' })).toThrow(WireError);
  });
});
