import { describe, expect, it } from 'vitest';
import type { Choice, Decision } from '@yacht/engine';
import { botTurnView, type BotShown } from '../../../src/match/botTurnView';
import { dice } from '../../support/scripted';

/** A decision written in the test — never one the bot under test produced. */
function decision(choice: Choice, alternatives: Choice[], targetBoxes: Decision['reason']['targetBoxes'], quirk?: Decision['randomness']['quirk']): Decision {
  return {
    ...choice,
    alternatives,
    reason: { targetBoxes, bonusEffect: 0, tableEffect: 0 },
    randomness: quirk ? { regret: 1.2, quirk } : { regret: 0 },
    mood: { risk: 0, bonusW: 0, boxW: {} },
  };
}

// 6 6 2 4 1, red blue green red green — the sketch's first roll (claude/sketches/BotTurn.dc.html).
const firstRoll = dice('66241', 'rbgrg');
// What these dice score in Classic and Color (GAME-DESIGN §3, §6.2): Sixes 12, Chance 19, …
const firstOptions = [
  { box: 'aces' as const, score: 1 },
  { box: 'twos' as const, score: 2 },
  { box: 'sixes' as const, score: 12 },
  { box: 'chance' as const, score: 19 },
];

function shown(over: Partial<BotShown>): BotShown {
  return { round: 1, seat: 1, rollsUsed: 1, dice: firstRoll, kept: 0, decision: null, options: firstOptions, ...over };
}

describe('botTurnView — before a decision', () => {
  it('no dice yet: the bot is about to roll', () => {
    const view = botTurnView(shown({ rollsUsed: 0, dice: null, options: [] }), 'lekha');
    expect(view).toMatchObject({ seat: 1, opponent: 'lekha', rollsUsed: 0, dice: null, move: null, targets: [], wrote: null });
  });

  it('the first roll on the table, nothing kept, nothing decided yet', () => {
    const view = botTurnView(shown({}), 'lekha');
    expect(view.dice).toEqual([
      { face: 6, color: 0, kept: false },
      { face: 6, color: 2, kept: false },
      { face: 2, color: 1, kept: false },
      { face: 4, color: 0, kept: false },
      { face: 1, color: 1, kept: false },
    ]);
    expect(view.move).toBeNull();
  });
});

describe('botTurnView — a hold', () => {
  const keepSixes = decision(
    { action: { kind: 'hold', mask: 0b00011 }, value: 18.2 },
    [
      { action: { kind: 'hold', mask: 0b01011 }, value: 19.4 },
      { action: { kind: 'score', box: 'chance' }, value: 9 },
    ],
    ['sixes', 'threeOfAKind'],
    'lekha.luckySixes',
  );

  it('keeps the dice of its mask and rolls the rest; raises them; names what it aims at', () => {
    const view = botTurnView(shown({ kept: 0b00011, decision: keepSixes }), 'lekha');

    expect(view.move).toEqual({ kind: 'keep', dice: [firstRoll[0], firstRoll[1]], rolls: 3 });
    expect(view.dice?.map((d) => d.kept)).toEqual([true, true, false, false, false]);
    expect(view.targets).toEqual(['sixes', 'threeOfAKind']);
    expect(view.wrote).toBeNull();
  });

  it('for debugging: the quirk, and the chosen among the alternatives, best first, with their values (D-033, D-035)', () => {
    const view = botTurnView(shown({ kept: 0b00011, decision: keepSixes }), 'lekha');

    expect(view.debug.quirk).toBe('lekha.luckySixes');
    expect(view.debug.options).toEqual([
      { move: { kind: 'keep', dice: [firstRoll[0], firstRoll[1], firstRoll[3]], rolls: 2 }, value: 19.4, chosen: false },
      { move: { kind: 'keep', dice: [firstRoll[0], firstRoll[1]], rolls: 3 }, value: 18.2, chosen: true },
      { move: { kind: 'score', box: 'chance', score: 19 }, value: 9, chosen: false },
    ]);
  });
});

describe('botTurnView — a score', () => {
  it('writes its box with the points these dice score there; no quirk', () => {
    const write = decision(
      { action: { kind: 'score', box: 'sixes' }, value: 21.7 },
      [{ action: { kind: 'score', box: 'chance' }, value: 4 }],
      ['sixes'],
    );
    const view = botTurnView(shown({ rollsUsed: 3, decision: write }), 'margo');

    expect(view.move).toEqual({ kind: 'score', box: 'sixes', score: 12 });
    expect(view.wrote).toEqual({ box: 'sixes', score: 12 });
    expect(view.dice?.every((d) => !d.kept)).toBe(true);
    expect(view.debug.quirk).toBeNull();
    expect(view.debug.options.map((o) => [o.value, o.chosen])).toEqual([[21.7, true], [4, false]]);
  });

  it('refuses a box the dice were not scored for: the decision and its dice disagree', () => {
    const write = decision({ action: { kind: 'score', box: 'yacht' }, value: 0 }, [], ['yacht']);
    expect(() => botTurnView(shown({ rollsUsed: 3, decision: write }), 'margo')).toThrow(/yacht/);
  });
});
