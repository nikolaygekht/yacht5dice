import { describe, expect, it } from 'vitest';
import type { BotView } from '../../../src/bot/BotView';
import type { ProfileParams } from '../../../src/bot/profile';
import { deficit, effectiveRisk, lossCertain, maxPossible, projection, totalAfter, winningBoxes } from '../../../src/bot/standings';
import type { BotTables } from '../../../src/bot/tables';
import type { CardView } from '../../../src/result/CardView';
import { classicRules, colorRules } from '../../../src/rules/config';
import { card } from '../../support/card';
import { roll } from '../../support/dice';

/** Reserve = the turns left, so a projection shows which n it used; the bonus a coin toss. */
const tables: BotTables = { reserve: (_box, n) => n, pBonus: () => 0.5 };
const UPPER_63 = { aces: 3, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 18 };

describe('T3 — a player’s projection (§8.7)', () => {
  it('grand total + the open boxes’ reserve at the player’s own turns left + the bonus’s chance × 35', () => {
    // Sixes 24, Chance 22: 46; 11 boxes open, so n = 11 each: 121; bonus not earned: 35 × 0.5
    expect(projection(card(classicRules, { sixes: 24, chance: 22 }), tables)).toBe(46 + 121 + 17.5);
  });

  it('a bonus already earned is in the grand total, and counted only there', () => {
    // upper 63 + bonus 35 = 98; 7 lower boxes open, n = 7: 49
    expect(projection(card(classicRules, UPPER_63), tables)).toBe(98 + 49);
  });
});

describe('T3 — a player’s maximum possible (§8.7, D-016)', () => {
  it('grand total + the most each open box can score + the upper bonus if still reachable', () => {
    // 46 + Aces…Fives 75 + 3K 30 + 4K 30 + FH 25 + SS 30 + LS 40 + Yacht 50 + bonus (24 + 75 ≥ 63) 35
    expect(maxPossible(card(classicRules, { sixes: 24, chance: 22 }))).toBe(46 + 75 + 205 + 35);
  });

  it('an upper bonus out of reach is not counted; nor are future Yacht bonuses', () => {
    // Aces…Fours written 0: Fives and Sixes at most 25 + 30 = 55 < 63. Yacht 50 written: no bonuses.
    const c = card(classicRules, { aces: 0, twos: 0, threes: 0, fours: 0, yacht: 50, chance: 20 });
    expect(maxPossible(c)).toBe(70 + 55 + 30 + 30 + 25 + 30 + 40);
  });

  it('an upper bonus reachable exactly at the threshold counts', () => {
    // upper 33, only Sixes open: 33 + 30 = 63
    const c = card(classicRules, { aces: 3, twos: 6, threes: 6, fours: 8, fives: 10, chance: 20 });
    expect(maxPossible(c)).toBe(53 + 30 + 205 + 35);
  });

  it('a finished card: its grand total', () => {
    const full = card(classicRules, Object.fromEntries(classicRules.boxes.map((b) => [b, 1])));
    expect(maxPossible(full)).toBe(full.totals.grand);
  });
});

describe('T3 — my total if I score this box now', () => {
  it('the box’s score', () => {
    expect(totalAfter(card(classicRules, { chance: 22 }), 'fullHouse', roll('3 3 3 5 5'))).toBe(22 + 25);
  });

  it('with the upper bonus it earns', () => {
    const c = card(classicRules, { aces: 3, twos: 6, threes: 9, fives: 15, sixes: 18 }); // 51
    expect(totalAfter(c, 'fours', roll('4 4 4 1 2'))).toBe(51 + 12 + 35);
  });

  it('with the Yacht bonus a second Yacht earns (the Joker)', () => {
    const c = card(classicRules, { yacht: 50 });
    expect(totalAfter(c, 'fours', roll('4 4 4 4 4'))).toBe(50 + 20 + 100);
  });

  it('and the Color Yacht bonus, in Color', () => {
    const c = card(colorRules, { yacht: 50 });
    expect(totalAfter(c, 'fives', roll('5r 5r 5r 5r 5r'))).toBe(50 + 25 + 100 + 100);
  });
});

const params = (p: Partial<ProfileParams>): ProfileParams => ({
  horizon: 2,
  reserveW: 1,
  bonusW: 1,
  risk: 0.1,
  boxW: {},
  colorAwareness: 1,
  impatience: 0,
  stopValue: null,
  tieBreak: 'lowestReserve',
  tableAwareness: 1,
  riskMax: 0.5,
  temperature: 0,
  cutoffK: 3,
  endgameT: 0.3,
  mood: { risk: 0, boxW: 0, bonusW: 0 },
  quirks: [],
  ...p,
});

const view = (me: CardView, opponents: CardView[], dice = '1 2 3 4 6'): BotView => ({
  rules: classicRules,
  dice: roll(dice),
  rollsUsed: 1,
  card: me,
  turnsLeft: 13 - me.filled,
  opponents,
});

describe('T4 — the deficit and the effective risk (§8.7, D-016)', () => {
  it('the deficit: the best opponent’s projection minus mine; 0 with no opponent', () => {
    const me = card(classicRules, { chance: 20 });
    const ahead = card(classicRules, { chance: 30 });
    const behind = card(classicRules, { chance: 10 });
    // the same open boxes and turns left: the difference is the grand totals
    expect(deficit(view(me, [behind, ahead]), tables)).toBe(10);
    expect(deficit(view(me, [behind]), tables)).toBe(-10);
    expect(deficit(view(me, []), tables)).toBe(0);
  });

  it('λ_eff = λ + tableAwareness × clamp(D / 40, −1, 1) × 0.4', () => {
    // behind by 20: 0.1 + 1 × 0.5 × 0.4
    expect(effectiveRisk(params({}), 20)).toBeCloseTo(0.3, 12);
    // ahead by 20: 0.1 − 0.2
    expect(effectiveRisk(params({}), -20)).toBeCloseTo(-0.1, 12);
    // tableAwareness 0.3, behind by 40: 0.1 + 0.3 × 1 × 0.4
    expect(effectiveRisk(params({ tableAwareness: 0.3 }), 40)).toBeCloseTo(0.22, 12);
    // tableAwareness 0: λ itself
    expect(effectiveRisk(params({ tableAwareness: 0 }), 100)).toBe(0.1);
  });

  it('no further than the character’s riskMax up, nor −0.5 down', () => {
    // behind by 100: D / 40 clamps at 1 → 0.1 + 0.4 = 0.5; with riskMax 0.3, 0.3
    expect(effectiveRisk(params({}), 100)).toBeCloseTo(0.5, 12);
    expect(effectiveRisk(params({ riskMax: 0.3 }), 100)).toBe(0.3);
    expect(effectiveRisk(params({ risk: 0.3, riskMax: 0.3 }), 40)).toBe(0.3);
    // ahead by 100: −0.4 − 0.4 = −0.8 → −0.5
    expect(effectiveRisk(params({ risk: -0.4 }), -100)).toBe(-0.5);
  });
});

describe('T5 — the close-out’s two tests (§8.7, D-016)', () => {
  // my last turn: every box written but Chance and Yacht
  const lastTurn = (scores: Partial<Record<string, number>>) =>
    card(classicRules, Object.fromEntries(classicRules.boxes.filter((b) => b !== 'chance').map((b) => [b, scores[b] ?? 10])));

  it('a guaranteed win: the legal boxes whose score now beats every opponent’s maximum possible', () => {
    // me: 12 boxes × 10 = 120, Chance open; dice 6 6 6 6 5 → Chance 29 → 149
    const me = lastTurn({});
    // an opponent finished at 140 (max 140) and one with Yacht open at 90 (max 140)
    const finished = card(classicRules, Object.fromEntries(classicRules.boxes.map((b) => [b, b === 'chance' ? 20 : 10])));
    const yachtOpen = card(classicRules, Object.fromEntries(classicRules.boxes.filter((b) => b !== 'yacht').map((b) => [b, 7.5])));
    expect(maxPossible(finished)).toBe(140);
    expect(maxPossible(yachtOpen)).toBe(140);
    expect(winningBoxes(view(me, [finished, yachtOpen], '6 6 6 6 5'))).toEqual(['chance']);
    // 1 1 1 2 2 → Chance 7 → 127: no win
    expect(winningBoxes(view(me, [finished, yachtOpen], '1 1 1 2 2'))).toEqual([]);
    // every opponent counts: 149 beats a finished 140, not one who can still reach 150
    const strong = card(classicRules, Object.fromEntries(classicRules.boxes.map((b) => [b, b === 'chance' ? 30 : 10])));
    expect(maxPossible(strong)).toBe(150);
    expect(winningBoxes(view(me, [finished], '6 6 6 6 5'))).toEqual(['chance']);
    expect(winningBoxes(view(me, [finished, strong], '6 6 6 6 5'))).toEqual([]);
    expect(winningBoxes(view(me, [strong, finished], '6 6 6 6 5'))).toEqual([]);
    // a tie is not a win: 140 against a maximum of 140 (Chance 6 6 4 2 2 = 20)
    expect(winningBoxes(view(me, [finished], '6 6 4 2 2'))).toEqual([]);
    // alone at the table there is no one to beat
    expect(winningBoxes(view(me, [], '6 6 6 6 5'))).toEqual([]);
  });

  it('a guaranteed loss: my maximum possible below some opponent’s grand total', () => {
    const me = lastTurn({}); // 120 + Chance at most 30 = 150
    const far = card(classicRules, Object.fromEntries(classicRules.boxes.map((b) => [b, 12]))); // 156 + bonus 35
    const near = card(classicRules, Object.fromEntries(classicRules.boxes.map((b) => [b, b === 'chance' ? 20 : 10]))); // 140
    expect(lossCertain(view(me, [near, far]))).toBe(true);
    expect(lossCertain(view(me, [near]))).toBe(false);
    // my most equal to an opponent's total: a tie is still possible — not lost
    const at150 = card(classicRules, Object.fromEntries(classicRules.boxes.map((b) => [b, b === 'chance' ? 30 : 10])));
    expect(lossCertain(view(me, [at150]))).toBe(false);
    expect(lossCertain(view(me, []))).toBe(false);
  });
});
