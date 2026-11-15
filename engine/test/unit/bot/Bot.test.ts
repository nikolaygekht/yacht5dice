import { describe, expect, it } from 'vitest';
import { Bot } from '../../../src/bot/Bot';
import type { BotView } from '../../../src/bot/BotView';
import type { Profile, ProfileParams } from '../../../src/bot/profile';
import { roster } from '../../../src/bot/roster';
import type { BotTables } from '../../../src/bot/tables';
import type { RollNumber } from '../../../src/dice/DiceSource';
import type { CardView } from '../../../src/result/CardView';
import type { BoxId } from '../../../src/rules/boxes';
import { classicRules, colorRules, type RulesConfig } from '../../../src/rules/config';
import { card } from '../../support/card';
import { roll } from '../../support/dice';

/** V = the score: weights 1, no reserve, no bonus effect. */
const plain: ProfileParams = {
  horizon: 2,
  reserveW: 0,
  bonusW: 0,
  risk: 0,
  boxW: {},
  colorAwareness: 1,
  impatience: 0,
  stopValue: null,
  tieBreak: [],
};
const zero: BotTables = { reserve: () => 0, pBonus: () => 0 };

const bot = (params: Partial<ProfileParams>, tables = zero, rules: RulesConfig = classicRules) =>
  new Bot({ id: 'test', homeMode: null, base: { ...plain, ...params } }, rules, tables);

const view = (dice: string, rollsUsed: RollNumber, c: CardView = card(classicRules)): BotView => ({
  rules: c.rules,
  dice: roll(dice),
  rollsUsed,
  card: c,
  turnsLeft: 13 - c.filled,
});

/** A Classic card with every box written 0 except `open`. */
const onlyOpen = (...open: BoxId[]) =>
  card(classicRules, Object.fromEntries(classicRules.boxes.filter((b) => !open.includes(b)).map((b) => [b, 0])));

describe('B4 — risk: μ + λσ chooses the hold (§8.4)', () => {
  // Yacht and Chance open, 6 6 6 6 5, one roll left. Score now: Chance 29. Hold the four sixes:
  // a six (1/6) makes the Yacht, 50; otherwise Chance 25…29. μ = (50 + 25 + 26 + 27 + 28 + 29) / 6.
  const outcomes = [50, 25, 26, 27, 28, 29];
  const mu = 185 / 6;
  const sigma = Math.sqrt(outcomes.reduce((s, v) => s + (v - mu) ** 2, 0) / 6);
  const v = view('6 6 6 6 5', 2, onlyOpen('yacht', 'chance'));

  it('λ = 0: the higher mean — hold the sixes', () => {
    const d = bot({ risk: 0 }).decide(v);
    expect(d.action).toEqual({ kind: 'hold', mask: 0b01111 });
    expect(d.value).toBeCloseTo(mu, 12);
  });

  it('λ = +0.5: the long shot, valued μ + σ/2', () => {
    const d = bot({ risk: 0.5 }).decide(v);
    expect(d.action).toEqual({ kind: 'hold', mask: 0b01111 });
    expect(d.value).toBeCloseTo(mu + 0.5 * sigma, 12);
  });

  it('λ = −0.5: μ − σ/2 < 29 — the sure Chance', () => {
    expect(mu - 0.5 * sigma).toBeLessThan(29);
    expect(bot({ risk: -0.5 }).decide(v).action).toEqual({ kind: 'score', box: 'chance' });
  });
});

describe('B6 — impatience and tie-break', () => {
  it('impatience is a bonus to scoring now: 29 + 2 beats the hold’s 30.83', () => {
    const d = bot({ impatience: 2 }).decide(view('6 6 6 6 5', 2, onlyOpen('yacht', 'chance')));
    expect(d.action).toEqual({ kind: 'score', box: 'chance' });
    expect(d.value).toBe(31);
    // "score now" is one option: the alternatives are holds
    expect(d.alternatives.map((a) => a.action.kind)).toEqual(['hold', 'hold', 'hold']);
  });

  const zeros = view('1 1 2 3 5', 3, onlyOpen('yacht', 'largeStraight'));

  it('equal values: the boxes the profile names first, in its order', () => {
    expect(bot({ tieBreak: ['yacht'] }).decide(zeros).action).toEqual({ kind: 'score', box: 'yacht' });
    expect(bot({ tieBreak: ['largeStraight', 'yacht'] }).decide(zeros).action).toEqual({
      kind: 'score',
      box: 'largeStraight',
    });
  });

  it('equal values, boxes not named: scorecard order', () => {
    expect(bot({ tieBreak: [] }).decide(zeros).action).toEqual({ kind: 'score', box: 'largeStraight' });
  });

  it('equal values by lowest reserve', () => {
    const tables = (y: number, ls: number): BotTables => ({
      reserve: (box) => (box === 'yacht' ? y : box === 'largeStraight' ? ls : 0),
      pBonus: () => 0,
    });
    expect(bot({ tieBreak: 'lowestReserve' }, tables(5, 3)).decide(zeros).action).toEqual({
      kind: 'score',
      box: 'largeStraight',
    });
    expect(bot({ tieBreak: 'lowestReserve' }, tables(1, 3)).decide(zeros).action).toEqual({
      kind: 'score',
      box: 'yacht',
    });
  });

  it('equal values and equal reserves: scorecard order', () => {
    expect(bot({ tieBreak: 'lowestReserve' }).decide(zeros).action).toEqual({ kind: 'score', box: 'largeStraight' });
  });

  it('holds of equal value: "score now" first, then the earlier mask', () => {
    // only Chance open, weighted 0: every hold is worth 0
    const d = bot({ horizon: 1, boxW: { chance: 0 } }).decide(view('1 2 3 4 5', 2, onlyOpen('chance')));
    expect(d).toEqual({
      action: { kind: 'score', box: 'chance' },
      value: 0,
      alternatives: [0, 1, 2].map((mask) => ({ action: { kind: 'hold', mask }, value: 0 })),
    });
  });
});

describe('B5 — horizon (§8.5)', () => {
  // Every box open, 1 2 3 4 6, two rolls left; V = the score.
  const v = view('1 2 3 4 6', 1);

  it('horizon 2 sees both rolls: hold 1 2 3 4, worth E_2 (the oracle’s 33.0556)', () => {
    const d = bot({ horizon: 2 }).decide(v);
    expect(d.action).toEqual({ kind: 'hold', mask: 0b01111 });
    expect(d.value).toBeCloseTo(33.05555555555556, 9);
  });

  it('horizon 1 sees one: the same hold, worth E_1 = (5 × 30 + 40) / 6', () => {
    const d = bot({ horizon: 1 }).decide(v);
    expect(d.action).toEqual({ kind: 'hold', mask: 0b01111 });
    expect(d.value).toBeCloseTo(190 / 6, 12);
  });

  it('no rolls left: the best box, with the next three', () => {
    const d = bot({}).decide(view('3 3 3 5 5', 3));
    expect(d).toEqual({
      action: { kind: 'score', box: 'fullHouse' },
      value: 25,
      alternatives: [
        { action: { kind: 'score', box: 'threeOfAKind' }, value: 19 },
        { action: { kind: 'score', box: 'chance' }, value: 19 },
        { action: { kind: 'score', box: 'fives' }, value: 10 },
      ],
    });
  });

  it('a hold decision lists the next three holds or "score now", by value', () => {
    const d = bot({}).decide(v);
    expect(d.alternatives).toHaveLength(3);
    const values = d.alternatives.map((a) => a.value);
    expect(values).toEqual([...values].sort((a, b) => b - a));
    expect(values[0]).toBeLessThanOrEqual(d.value);
  });

  describe('horizon 0: the naive hold', () => {
    const rookie = (params: Partial<ProfileParams>) =>
      bot({ horizon: 0, tieBreak: ['threeOfAKind'], stopValue: 20, ...params });

    it('holds what contributes to the best box: 4 4 4 1 2 → Three of a Kind (15), keep the fours', () => {
      expect(rookie({}).decide(view('4 4 4 1 2', 1))).toEqual({
        action: { kind: 'hold', mask: 0b00111 },
        value: 15,
        alternatives: [],
      });
    });

    it('scores when V(target) + impatience reaches stopValue: 15 + 5 = 20', () => {
      expect(rookie({ impatience: 5 }).decide(view('4 4 4 1 2', 1)).action).toEqual({
        kind: 'score',
        box: 'threeOfAKind',
      });
    });

    it('scores when every die contributes', () => {
      expect(rookie({ stopValue: null }).decide(view('2 3 4 5 6', 1)).action).toEqual({
        kind: 'score',
        box: 'largeStraight',
      });
    });

    it('plays Color too: 1r 2g 3r 4b 5r, only Red Flush and Chance open → Chance is the target, keep 4 and 5', () => {
      const c = card(colorRules, Object.fromEntries(colorRules.boxes.filter((b) => b !== 'redFlush' && b !== 'chance').map((b) => [b, 0])));
      // Red Flush 0, Chance 15: the target is Chance — hold 4 and 5
      expect(bot({ horizon: 0 }, zero, colorRules).decide(view('1r 2g 3r 4b 5r', 1, c)).action).toEqual({
        kind: 'hold',
        mask: 0b11000,
      });
    });
  });
});

describe('C3 — the bot in Color, horizons 1 and 2 (§5, §8.4)', () => {
  // only Red Flush open; four reds and a green
  const c = card(colorRules, Object.fromEntries(colorRules.boxes.filter((b) => b !== 'redFlush').map((b) => [b, 0])));
  const v = (rollsUsed: RollNumber): BotView => ({ rules: colorRules, dice: roll('1r 2r 3r 4r 5g'), rollsUsed, card: c, turnsLeft: 1 });

  it('horizon 1, one roll left: hold the four reds, worth 35/3', () => {
    const d = bot({ horizon: 1 }, zero, colorRules).decide(v(2));
    expect(d.action).toEqual({ kind: 'hold', mask: 0b01111 });
    expect(d.value).toBeCloseTo(35 / 3, 12);
  });

  it('horizon 2, two rolls left: the same hold, worth 35 × 5/9', () => {
    const d = bot({ horizon: 2 }, zero, colorRules).decide(v(1));
    expect(d.action).toEqual({ kind: 'hold', mask: 0b01111 });
    expect(d.value).toBeCloseTo((35 * 5) / 9, 12);
  });

  it('no colour sense: with colorAwareness 0 the flush is worth nothing, and the bot scores its 0 now', () => {
    expect(bot({ horizon: 2, colorAwareness: 0 }, zero, colorRules).decide(v(1)).action).toEqual({
      kind: 'score',
      box: 'redFlush',
    });
  });
});

describe('the Joker binds the bot too (§4.4, §6.1)', () => {
  it('a second Yacht with its upper box empty: only that box, whatever else scores more', () => {
    // Yacht = 50, Fours empty: 4 4 4 4 4 must go in Fours (20 + 100), though Chance would also earn 120
    const c = card(classicRules, { yacht: 50 });
    const d = bot({}).decide(view('4 4 4 4 4', 3, c));
    expect(d.action).toEqual({ kind: 'score', box: 'fours' });
    expect(d.alternatives).toEqual([]);
  });

  it('…and "score now" inside the search is worth only that box', () => {
    // one roll left, holding all five: E_0 = Fours, 20 + 100 = 120; Large Straight (40 + 100) is not offered
    const c = card(classicRules, { yacht: 50 });
    const d = bot({ horizon: 1 }).decide(view('4 4 4 4 4', 2, c));
    expect(d.action).toEqual({ kind: 'score', box: 'fours' });
    expect(d.value).toBe(120);
  });
});

describe('Bot — refusals', () => {
  it('a parameter out of range', () => {
    expect(() => bot({ risk: 0.9 })).toThrow(RangeError);
  });


  it('a view under other rules than its own', () => {
    expect(() => bot({}).decide(view('1 2 3 4 6', 1, card(colorRules)))).toThrow(RangeError);
  });

  it('every roster profile makes a bot in both modes', () => {
    const profiles: readonly Profile[] = roster;
    for (const p of profiles) {
      expect(() => new Bot(p, classicRules, zero)).not.toThrow();
      expect(() => new Bot(p, colorRules, zero)).not.toThrow();
    }
  });
});
