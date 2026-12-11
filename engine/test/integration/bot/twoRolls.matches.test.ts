// A regression snapshot (DEV_APPROACH §4: it guards against unintended change, it never proves
// correctness) — step 013: with two rolls left, dominance is judged over the values the bot's next
// choice reaches (§8.4), not over E_0. On this position from a real match the two disagree: judged
// over E_0, the cautious bot would keep the 6 alone; judged as it should be, it keeps 3 6. Written by
// the engine when the rule was made (D-037, D-038).
import { describe, expect, it } from 'vitest';
import {
  Bot,
  BotTurnController,
  Match,
  TurnController,
  classicRules,
  classicTables,
  freeGame,
  magistr,
  margo,
  moodStream,
  streamsFrom,
  tablesFromData,
  type BotQuestion,
} from '../../../src';

describe('two rolls left: dominance over the next choice’s values (step 013)', () => {
  it('seed 2, three turns left, 2 5 3 6 2: a cautious Margo keeps 3 6', () => {
    const tables = tablesFromData(classicRules, classicTables);
    const match = new Match({ rules: classicRules, mode: freeGame, lineUp: ['bot'], seed: 2 });
    const bots = new BotTurnController(match, new TurnController(match));
    const player = new Bot(magistr, classicRules, tables, moodStream(2, 0));
    let found: BotQuestion | null = null;
    while (!match.isOver && !found) {
      const q = bots.question();
      if (q && q.view.rollsUsed === 1 && q.view.turnsLeft === 3) found = q;
      else bots.apply(q && player.decide(q.view, streamsFrom(q.seeds)));
    }
    expect(found?.view.dice.map((d) => d.face)).toEqual([2, 5, 3, 6, 2]);
    const cautious = new Bot({ ...margo, base: { ...margo.base, risk: -0.4, tableAwareness: 0 } }, classicRules, tables);
    expect(cautious.decide((found as BotQuestion).view).action).toEqual({ kind: 'hold', mask: 0b01100 });
  });
});
