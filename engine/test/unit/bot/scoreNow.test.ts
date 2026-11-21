import { describe, expect, it } from 'vitest';
import { buildSpace, type DiceSpace } from '../../../src/bot/diceSpace';
import type { ProfileParams } from '../../../src/bot/profile';
import { scoreNow } from '../../../src/bot/scoreNow';
import { startingTables } from '../../../src/bot/tables';
import { boxValue, type ValueContext } from '../../../src/bot/value';
import type { CardView } from '../../../src/result/CardView';
import type { BoxId } from '../../../src/rules/boxes';
import { classicRules, colorRules, type RulesConfig } from '../../../src/rules/config';
import { legalBoxes } from '../../../src/scoring/scoring';
import { card } from '../../support/card';

const params: ProfileParams = {
  horizon: 2,
  reserveW: 1,
  bonusW: 1,
  risk: 0,
  boxW: {},
  colorAwareness: 1,
  impatience: 0,
  stopValue: null,
  tieBreak: 'lowestReserve',
  tableAwareness: 0,
  riskMax: 0.5,
  temperature: 0,
  cutoffK: 3,
  endgameT: 0.3,
  mood: { risk: 0, boxW: 0, bonusW: 0 },
  quirks: [],
};

/** Every five-dice multiset where the table and the direct best V over the legal boxes differ. */
function mismatches(space: DiceSpace, rules: RulesConfig, c: CardView, p: Partial<ProfileParams> = {}): string[] {
  const ctx: ValueContext = { card: c, turnsLeft: 6, params: { ...params, ...p }, tables: startingTables(rules) };
  const { e0: table, best } = scoreNow(space, c, rules, (box, r) => boxValue(box, r, ctx));
  const wrong: string[] = [];
  for (const k of space.full) {
    const r = space.roll(k);
    const direct = Math.max(...legalBoxes(r, c, rules).map((box) => boxValue(box, r, ctx)));
    // the best box gives the best value (on a tie, any of them)
    if (best[k] === undefined || boxValue(best[k] as BoxId, r, ctx) !== direct) wrong.push(`best box of ${k}: ${best[k]}`);
    if (table[k] !== direct) wrong.push(`${r.map((d) => `${d.face}${'rgb'[d.color]}`).join(' ')}: ${table[k]} ≠ ${direct}`);
  }
  return wrong;
}

describe('C2 — E_0 for every five dice: the best V over the legal boxes (§8.3, §8.4)', () => {
  const color = buildSpace('color');

  it('Color, an empty card — all 26,334 multisets', () => {
    expect(mismatches(color, colorRules, card(colorRules))).toEqual([]);
  });

  it('Color, Yacht written 50: the Joker and the Color Yacht bonus', () => {
    expect(mismatches(color, colorRules, card(colorRules, { yacht: 50, threes: 9 }))).toEqual([]);
  });

  it('Color, Yacht written 0: the Joker without bonuses', () => {
    expect(mismatches(color, colorRules, card(colorRules, { yacht: 0, aces: 2 }))).toEqual([]);
  });

  it('Color, colour boxes partly written, colorAwareness 0.3 and style weights', () => {
    const c = card(colorRules, { redFlush: 35, colorFullHouse: 0, fours: 12, chance: 20 });
    const p = { colorAwareness: 0.3, boxW: { blueFlush: 1.4, sixes: 0.8 } };
    expect(mismatches(color, colorRules, c, p)).toEqual([]);
  });

  it('Classic — all 252 multisets, on an empty card and with Yacht written', () => {
    const classic = buildSpace('classic');
    expect(mismatches(classic, classicRules, card(classicRules))).toEqual([]);
    expect(mismatches(classic, classicRules, card(classicRules, { yacht: 50, fives: 15 }))).toEqual([]);
  });
});

describe('R6 — the best box of each five dice, for the explanation (§8.9)', () => {
  it('on a tie the first: the first empty value box, before any colour box; none below five dice', () => {
    const color = buildSpace('color');
    const c = card(colorRules, { aces: 0 });
    const { best } = scoreNow(color, c, colorRules, () => 10);
    const fives = Array.from(color.full).filter((k) => !color.isYacht(k));
    expect(new Set(fives.map((k) => best[k]))).toEqual(new Set(['twos']));
    expect(best[0]).toBeUndefined();
  });
});
