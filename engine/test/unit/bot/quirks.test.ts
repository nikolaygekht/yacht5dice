import { describe, expect, it } from 'vitest';
import type { BotView } from '../../../src/bot/BotView';
import { triggered } from '../../../src/bot/quirks';
import type { RollNumber } from '../../../src/dice/DiceSource';
import type { CardView } from '../../../src/result/CardView';
import { classicRules, colorRules } from '../../../src/rules/config';
import { card } from '../../support/card';
import { roll } from '../../support/dice';
import { scoreFor } from '../../../src/scoring/scoring';
import type { BoxId } from '../../../src/rules/boxes';

const view = (dice: string, rollsUsed: RollNumber, c: CardView = card(colorRules)): BotView => ({
  rules: c.rules,
  dice: roll(dice),
  rollsUsed,
  card: c,
  turnsLeft: c.rules.boxes.length - c.filled,
  opponents: [],
});

/** V = the box's score on the view's card. */
const byScore = (v: BotView) => (box: BoxId) => scoreFor(box, v.dice, v.card, v.rules);
const fires = (id: Parameters<typeof triggered>[0], v: BotView) => triggered(id, v, byScore(v));

describe('R5 — the in-character mistakes of §9.2, as DESIGN.md makes them exact', () => {
  it('Timmy, “colourful means good”: Color, 3 or 4 of a colour, rolls left → hold that colour', () => {
    expect(fires('tema.colourful', view('1r 2g 3r 4r 5b', 1))).toEqual({ kind: 'hold', mask: 0b01101 });
    expect(fires('tema.colourful', view('1r 2g 3b 4r 5b', 1))).toBeNull(); // 2 of each at most
    expect(fires('tema.colourful', view('1r 2g 3r 4r 5b', 3))).toBeNull(); // no rolls left
    expect(fires('tema.colourful', view('1r 2r 3r 4r 5r', 1))).toBeNull(); // a flush: nothing to roll for
    expect(fires('tema.colourful', view('1r 2g 3r 4r 5b', 1, card(classicRules)))).toBeNull(); // Classic
  });

  it('Timmy, “Chance, just in case”: the best V below 15, Chance legal → score in Chance', () => {
    // 1 1 2 3 5: the best score is Chance's 12 — below 15
    expect(fires('tema.chanceJustInCase', view('1 1 2 3 5', 1))).toEqual({ kind: 'score', box: 'chance' });
    // 5 5 5 1 2: Three of a Kind 18 — not below 15
    expect(fires('tema.chanceJustInCase', view('5 5 5 1 2', 1))).toBeNull();
    expect(fires('tema.chanceJustInCase', view('1 1 2 3 5', 1, card(colorRules, { chance: 20 })))).toBeNull();
  });

  it('Mrs. Pemberton, “Yacht is frivolous”: after roll 2, four of a face, Yacht empty → the better of that face’s box and Four of a Kind', () => {
    // 5 5 5 5 2: Fives 20, Four of a Kind 22 — by V (here the score)
    expect(fires('zina.yachtFrivolous', view('5 5 5 5 2', 2))).toEqual({ kind: 'score', box: 'fourOfAKind' });
    // Four of a Kind written: Fives
    expect(fires('zina.yachtFrivolous', view('5 5 5 5 2', 2, card(colorRules, { fourOfAKind: 0 })))).toEqual({ kind: 'score', box: 'fives' });
    expect(fires('zina.yachtFrivolous', view('5 5 5 5 2', 1))).toBeNull(); // after roll 1
    expect(fires('zina.yachtFrivolous', view('5 5 5 2 2', 2))).toBeNull(); // three of a face
    expect(fires('zina.yachtFrivolous', view('5 5 5 5 2', 2, card(colorRules, { yacht: 50 })))).toBeNull();
    expect(fires('zina.yachtFrivolous', view('5 5 5 5 2', 2, card(colorRules, { fives: 10, fourOfAKind: 0 })))).toBeNull();
  });

  it('Lenny, “big or nothing”: a run of 4, not 5, Large Straight empty, rolls left → hold the run', () => {
    expect(fires('lekha.bigOrNothing', view('2 3 4 5 5', 1))).toEqual({ kind: 'hold', mask: 0b01111 });
    expect(fires('lekha.bigOrNothing', view('2 3 4 5 6', 1))).toBeNull(); // made already
    expect(fires('lekha.bigOrNothing', view('2 3 4 6 6', 1))).toBeNull(); // a run of 3
    expect(fires('lekha.bigOrNothing', view('2 3 4 5 5', 3))).toBeNull();
    expect(fires('lekha.bigOrNothing', view('2 3 4 5 5', 1, card(colorRules, { largeStraight: 0 })))).toBeNull();
  });

  it('Lenny, “sixes are lucky”: after roll 1, two or more sixes (not five) → hold the sixes', () => {
    expect(fires('lekha.luckySixes', view('6 2 6 4 1', 1))).toEqual({ kind: 'hold', mask: 0b00101 });
    expect(fires('lekha.luckySixes', view('6 2 5 4 1', 1))).toBeNull();
    expect(fires('lekha.luckySixes', view('6 2 6 4 1', 2))).toBeNull();
    expect(fires('lekha.luckySixes', view('6 6 6 6 6', 1))).toBeNull();
  });

  it('Iris, “colour beats numbers”: Color, 3+ of a colour and 3+ of a face, rolls left → hold the colour', () => {
    expect(fires('iris.colourOverNumbers', view('4r 4g 4b 2r 6r', 1))).toEqual({ kind: 'hold', mask: 0b11001 });
    expect(fires('iris.colourOverNumbers', view('4r 4g 1b 2r 6r', 1))).toBeNull(); // two fours
    expect(fires('iris.colourOverNumbers', view('4r 4g 4b 2g 6b', 1))).toBeNull(); // two of each colour
    expect(fires('iris.colourOverNumbers', view('4r 4g 4b 2r 6r', 3))).toBeNull(); // no rolls left
    expect(fires('iris.colourOverNumbers', view('4r 4r 4r 2r 6r', 1))).toBeNull(); // a flush: nothing to roll for
    expect(fires('iris.colourOverNumbers', view('4r 4g 4b 2r 6r', 1, card(classicRules)))).toBeNull(); // Classic
  });

  it('Old Frank, “didn’t notice the flush”: Color, 4+ of a colour → colour awareness 0 for this decision', () => {
    expect(fires('fedor.missedFlush', view('1b 2b 3b 4b 6g', 1))).toEqual({ kind: 'params', params: { colorAwareness: 0 } });
    expect(fires('fedor.missedFlush', view('1b 2b 3b 4r 6g', 1))).toBeNull();
    expect(fires('fedor.missedFlush', view('1b 2b 3b 4b 6g', 1, card(classicRules)))).toBeNull();
  });
});

describe('R5 — the quirks read the bot’s V, not the score', () => {
  it('Timmy’s Chance: below 15 strictly — a best V of exactly 15 is not', () => {
    const v = view('1 1 2 3 5', 1);
    expect(triggered('tema.chanceJustInCase', v, () => 15)).toBeNull();
    expect(triggered('tema.chanceJustInCase', v, () => 14.99)).toEqual({ kind: 'score', box: 'chance' });
  });

  it('Mrs. Pemberton’s box: the face’s box when its V is higher, and on a tie', () => {
    const v = view('5 5 5 5 2', 2);
    expect(triggered('zina.yachtFrivolous', v, (box) => (box === 'fives' ? 30 : 22))).toEqual({ kind: 'score', box: 'fives' });
    expect(triggered('zina.yachtFrivolous', v, () => 22)).toEqual({ kind: 'score', box: 'fives' });
  });
});
