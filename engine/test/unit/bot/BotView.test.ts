import { describe, expect, it } from 'vitest';
import { viewFor } from '../../../src/bot/BotView';
import { Match } from '../../../src/match/Match';
import { freeGame } from '../../../src/match/modes';
import { TurnController } from '../../../src/match/TurnController';
import { classicRules } from '../../../src/rules/config';
import { scriptedSource, text } from '../../support/dice';
import { violation } from '../../support/violation';

function match(lineUp: ('human' | 'bot')[], dice: string) {
  const mode = { ...freeGame, dice: () => ({ sourceFor: () => scriptedSource(dice) }) };
  const m = new Match({ rules: classicRules, mode, lineUp, seed: 0 });
  return { match: m, turns: new TurnController(m) };
}

describe('BotView — what the bot may see (§8.1)', () => {
  it("the dice, the rolls used, the seat's own card and the turns left", () => {
    const { match: m, turns } = match(['human', 'bot'], '1 2 3 4 6  5 5 5 5 5  5 5 5 5 5');
    turns.begin().roll();
    turns.finish('chance'); // seat 0, round 1
    const rolls = turns.begin(); // seat 1, round 1
    rolls.roll();
    rolls.roll();
    const view = viewFor(m, rolls);
    expect(view.rules).toBe(classicRules);
    expect(view.dice.map(text).join(' ')).toBe('5r 5g 5b 5r 5g');
    expect(view.rollsUsed).toBe(2);
    expect(view.card).toBe(m.seats[1]?.card);
    expect(view.turnsLeft).toBe(13);
  });

  it('the opponents’ cards, as the match lets this seat see them (§8.7)', () => {
    const { match: m, turns } = match(['human', 'bot'], '1 2 3 4 6  5 5 5 5 5  5 5 5 5 5');
    turns.begin().roll();
    turns.finish('chance');
    const rolls = turns.begin();
    rolls.roll();
    // Free game: the person's card as it stands — this round's Chance in it
    expect(viewFor(m, rolls).opponents).toEqual(m.opponentsOf(1));
    expect(viewFor(m, rolls).opponents[0]?.score('chance')).toBe(16);
  });

  it('nothing else: exactly these six fields — the opponents added by §8.7', () => {
    const { match: m, turns } = match(['bot'], '1 2 3 4 6');
    const rolls = turns.begin();
    rolls.roll();
    expect(Object.keys(viewFor(m, rolls)).sort()).toEqual(['card', 'dice', 'opponents', 'rollsUsed', 'rules', 'turnsLeft']);
  });

  it('turns left counts this one: 1 on the last turn', () => {
    const { match: m, turns } = match(['bot'], '1 2 3 4 6 '.repeat(13));
    for (const box of classicRules.boxes.slice(0, 12)) {
      turns.begin().roll();
      turns.finish(box);
    }
    const rolls = turns.begin();
    rolls.roll();
    expect(viewFor(m, rolls).turnsLeft).toBe(1);
  });

  it('no view before the first roll', () => {
    const { match: m, turns } = match(['bot'], '1 2 3 4 6');
    const rolls = turns.begin();
    expect(violation(() => viewFor(m, rolls))).toBe('notRolled');
  });
});
