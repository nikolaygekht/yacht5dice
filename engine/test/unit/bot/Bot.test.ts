import { describe, expect, it } from 'vitest';
import { Bot } from '../../../src/bot/Bot';
import type { BotView } from '../../../src/bot/BotView';
import type { Profile, ProfileParams } from '../../../src/bot/profile';
import { roster } from '../../../src/bot/roster';
import { classicTables } from '../../../src/bot/data/classic';
import { tablesFromData, type BotTables } from '../../../src/bot/tables';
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
  tableAwareness: 0,
  riskMax: 0.5,
  temperature: 0,
  cutoffK: 3,
  endgameT: 0.3,
  mood: { risk: 0, boxW: 0, bonusW: 0 },
  quirks: [],
};
const zero: BotTables = { reserve: () => 0, pBonus: () => 0 };

const BASIC = { classic: 'basic', color: 'basic' } as const;
const bot = (params: Partial<ProfileParams>, tables = zero, rules: RulesConfig = classicRules) =>
  new Bot({ id: 'test', homeMode: null, tier: BASIC, base: { ...plain, ...params } }, rules, tables);

const view = (dice: string, rollsUsed: RollNumber, c: CardView = card(classicRules)): BotView => ({
  rules: c.rules,
  dice: roll(dice),
  rollsUsed,
  card: c,
  turnsLeft: 13 - c.filled,
  opponents: [],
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
    expect(d).toMatchObject({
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
    expect(d).toMatchObject({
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
      expect(rookie({}).decide(view('4 4 4 1 2', 1))).toMatchObject({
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
  const v = (rollsUsed: RollNumber): BotView => ({ rules: colorRules, dice: roll('1r 2r 3r 4r 5g'), rollsUsed, card: c, turnsLeft: 1, opponents: [] });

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

describe('the free Joker frees the bot too (§4.4, §6.1, D-053)', () => {
  it('a second Yacht with its upper box empty: every empty box weighed, not only Fours', () => {
    const c = card(classicRules, { yacht: 50 });
    const d = bot({}).decide(view('4 4 4 4 4', 3, c));
    expect(d.action.kind).toBe('score');
    expect(d.alternatives.length).toBeGreaterThan(0);
  });

  it('…and "score now" inside the search is worth the best box at full value', () => {
    // one roll left, holding all five: E_0 is at least Large Straight's 40 + the Yacht bonus 100
    const c = card(classicRules, { yacht: 50 });
    const d = bot({ horizon: 1 }).decide(view('4 4 4 4 4', 2, c));
    expect(d.action.kind).toBe('score');
    expect(d.value).toBeGreaterThanOrEqual(140);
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

describe('T4, T5 — the bot reads the standings (§8.7, D-016)', () => {
  /** A view with opponents; the zero tables make a projection the grand total. */
  const withOpponents = (dice: string, rollsUsed: RollNumber, c: CardView, opponents: CardView[], turnsLeft = 13 - c.filled): BotView => ({
    rules: c.rules,
    dice: roll(dice),
    rollsUsed,
    card: c,
    turnsLeft,
    opponents,
  });

  it('λ_eff throughout the decision: 20 behind, tableAwareness 1 — λ 0 becomes 0.2', () => {
    // Yacht and Chance open, 6 6 6 6 5, one roll left (B4): hold the sixes, μ = 185/6
    const mine = onlyOpen('yacht', 'chance');
    const rival = card(classicRules, { ...Object.fromEntries(classicRules.boxes.filter((b) => b !== 'yacht' && b !== 'chance').map((b) => [b, 0])), chance: 20 });
    const outcomes = [50, 25, 26, 27, 28, 29];
    const mu = 185 / 6;
    const sigma = Math.sqrt(outcomes.reduce((s, v) => s + (v - mu) ** 2, 0) / 6);
    const d = bot({ tableAwareness: 1 }).decide(withOpponents('6 6 6 6 5', 2, mine, [rival]));
    expect(d.action).toEqual({ kind: 'hold', mask: 0b01111 });
    expect(d.value).toBeCloseTo(mu + 0.2 * sigma, 12);
    // tableAwareness 0: the standings change nothing
    expect(bot({ tableAwareness: 0 }).decide(withOpponents('6 6 6 6 5', 2, mine, [rival])).value).toBeCloseTo(mu, 12);
  });

  // my last turn: every box but Chance written 10 — 120
  const lastTurn = () => card(classicRules, Object.fromEntries(classicRules.boxes.filter((b) => b !== 'chance').map((b) => [b, 10])));
  const finished140 = () => card(classicRules, Object.fromEntries(classicRules.boxes.map((b) => [b, b === 'chance' ? 20 : 10])));

  it('a guaranteed win on the last turn: scored at once, no reroll', () => {
    // Chance 6 6 6 6 1 = 25: 145 > the opponent's 140. Alone, the bot would reroll the 1.
    expect(bot({ tableAwareness: 1 }).decide(withOpponents('6 6 6 6 1', 1, lastTurn(), [finished140()], 1))).toMatchObject({
      action: { kind: 'score', box: 'chance' },
      value: 25,
      alternatives: [],
    });
    expect(bot({ tableAwareness: 1 }).decide(withOpponents('6 6 6 6 1', 1, lastTurn(), [], 1)).action.kind).toBe('hold');
    expect(bot({ tableAwareness: 0 }).decide(withOpponents('6 6 6 6 1', 1, lastTurn(), [finished140()], 1)).action.kind).toBe('hold');
  });

  it('not before the last turn — neither the sure win nor the miracle', () => {
    const twoLeft = card(classicRules, Object.fromEntries(classicRules.boxes.filter((b) => b !== 'chance' && b !== 'yacht').map((b) => [b, 10])));
    // an opponent finished at 91: Chance 25 now would leave me at 135 — a win, but not on my last turn
    const done91 = card(classicRules, Object.fromEntries(classicRules.boxes.map((b) => [b, 7])));
    expect(bot({ tableAwareness: 1 }).decide(withOpponents('6 6 6 6 1', 1, twoLeft, [done91], 2)).action.kind).toBe('hold');
    // an opponent at 191: my most is 110 + 30 + 50 = 190 — lost, but not my last turn: λ by the deficit
    // (81 behind, so −0.5 + 0.4 = −0.1), not riskMax 0.3. Hold the sixes: Yacht 50 on a six, else Chance.
    const at191 = card(classicRules, Object.fromEntries(classicRules.boxes.map((b) => [b, 12])));
    const outcomes = [50, 25, 26, 27, 28, 29];
    const mu = 185 / 6;
    const sigma = Math.sqrt(outcomes.reduce((s, v) => s + (v - mu) ** 2, 0) / 6);
    const d = bot({ tableAwareness: 1, risk: -0.5, riskMax: 0.3 }).decide(withOpponents('6 6 6 6 1', 2, twoLeft, [at191], 2));
    expect(d.action).toEqual({ kind: 'hold', mask: 0b01111 });
    expect(d.value).toBeCloseTo(mu - 0.1 * sigma, 12);
  });

  it('a guaranteed loss on the last turn: plays for a miracle at riskMax', () => {
    // only Yacht open, 6 6 6 6 1, one roll left: hold the sixes, μ = 50/6, σ = 50·√5/6
    const yachtLast = card(classicRules, Object.fromEntries(classicRules.boxes.filter((b) => b !== 'yacht').map((b) => [b, 10])));
    const far = card(classicRules, Object.fromEntries(classicRules.boxes.map((b) => [b, 12]))); // 191 > my 120 + 50
    const cautious = bot({ tableAwareness: 1, risk: -0.5, riskMax: 0.3 });
    const d = cautious.decide(withOpponents('6 6 6 6 1', 2, yachtLast, [far], 1));
    expect(d.action).toEqual({ kind: 'hold', mask: 0b01111 });
    expect(d.value).toBeCloseTo(50 / 6 + 0.3 * ((50 * Math.sqrt(5)) / 6), 12);
    // an opponent still to play, Yacht open: 84 now, 134 at most — no sure win (my 120 + 0), no loss;
    // 36 behind me, so λ −0.5 − 0.36 clamps at −0.5: μ − σ/2 < 0 ranks the zero now first — but holding
    // the sixes is never worse than 0 and is 50 one time in six: it dominates the zero, which is
    // dropped (D-038), and the cautious bot holds them too
    const toPlay = card(classicRules, Object.fromEntries(classicRules.boxes.filter((b) => b !== 'yacht').map((b) => [b, 7])));
    expect(cautious.decide(withOpponents('6 6 6 6 1', 2, yachtLast, [toPlay], 1)).action).toEqual({ kind: 'hold', mask: 0b01111 });
  });

  it('a bot that does not read the standings does not play for a miracle (step 029)', () => {
    // the same lost last turn, tableAwareness 0: λ stays its own −0.5 — the standings change nothing
    const yachtLast = card(classicRules, Object.fromEntries(classicRules.boxes.filter((b) => b !== 'yacht').map((b) => [b, 10])));
    const far = card(classicRules, Object.fromEntries(classicRules.boxes.map((b) => [b, 12])));
    const d = bot({ tableAwareness: 0, risk: -0.5, riskMax: 0.3 }).decide(withOpponents('6 6 6 6 1', 2, yachtLast, [far], 1));
    expect(d.action).toEqual({ kind: 'hold', mask: 0b01111 });
    expect(d.reason.tableEffect).toBe(0);
    expect(d.reason.bonusEffect).toBe(0); // a hold writes no box: no bonus effect (§8.9)
    expect(d.value).toBeCloseTo(50 / 6 - 0.5 * ((50 * Math.sqrt(5)) / 6), 12);
  });
});

describe('dominated options are never chosen (D-036, D-037, D-038)', () => {
  // Only Fives open, one roll left, 5 5 3 3 1: 5 5 and three rolled reach 10 + 5 × Binomial(3, 1/6);
  // keeping a 3 or the 1 as well rolls fewer dice — never more fives — and scoring 10 now never more
  // than 10: every other option is dominated by 5 5.
  const v = view('5 5 3 3 1', 2, onlyOpen('fives'));
  const draws = (u: number) => ({ choice: { nextUint32: () => Math.floor(u * 0x1_0000_0000) }, quirk: { nextUint32: () => 0xffff_ffff } });

  it('D-036, as Margo met it: upper 54, Yacht 50, the measured tables, λ −0.4 — 5 5, where μ + λσ alone took 5 5 3', () => {
    // 5 5 makes the bonus for sure, so the bonus narrows every outcome alike; keeping the 3 as well
    // rolls two dice, not three: a smaller spread, never more fives
    const d036 = card(classicRules, { aces: 3, twos: 6, threes: 9, fours: 12, sixes: 24, threeOfAKind: 24, fourOfAKind: 20, fullHouse: 25, smallStraight: 30, largeStraight: 40, yacht: 50, chance: 22 });
    const margoLike = bot({ risk: -0.4 }, tablesFromData(classicRules, classicTables));
    expect(margoLike.decide(view('5 5 3 3 1', 2, d036)).action).toEqual({ kind: 'hold', mask: 0b00011 });
  });

  it('two rolls left too (horizon 2): 5 5 kept, never 5 5 3 — over the values its next choice reaches', () => {
    const d036 = card(classicRules, { aces: 3, twos: 6, threes: 9, fours: 12, sixes: 24, threeOfAKind: 24, fourOfAKind: 20, fullHouse: 25, smallStraight: 30, largeStraight: 40, yacht: 50, chance: 22 });
    const margoLike = bot({ risk: -0.4, horizon: 2 }, tablesFromData(classicRules, classicTables));
    expect(margoLike.decide(view('5 5 3 3 1', 1, d036)).action).toEqual({ kind: 'hold', mask: 0b00011 });
  });

  it('layer 1 picks among the undominated only: whatever the draw, 5 5', () => {
    for (const u of [0, 0.3, 0.6, 0.9999]) expect(bot({ risk: -0.4, temperature: 4 }).decide(v, draws(u)).action).toEqual({ kind: 'hold', mask: 0b00011 });
  });
});

describe('R4 — layer 1 in the decision (§8.8, D-019)', () => {
  const draws = (...us: number[]) => {
    let i = 0;
    const rng = { nextUint32: () => Math.floor((us[i++] ?? 0) * 0x1_0000_0000) };
    return { choice: rng, quirk: { nextUint32: () => 0xffff_ffff } };
  };

  it('with rolls left, each legal box is an option beside the holds: a near-equal box can be taken', () => {
    // 3 3 3 5 5, no rolls left: FH 25, 3K 19, Chance 19, Fives 10 … At T 0 the best, as before
    const v = view('3 3 3 5 5', 3);
    expect(bot({ temperature: 0 }).decide(v, draws(0.99)).action).toEqual({ kind: 'score', box: 'fullHouse' });
    // T 4, cutoff 12: FH, 3K and Chance (≥ 13) are candidates, Fives (10) is not; a draw near 1 takes the last
    expect(bot({ temperature: 4 }).decide(v, draws(0.9999)).action).toEqual({ kind: 'score', box: 'chance' });
  });

  it('the last 3 turns: T × endgameT — the same draw now takes the best', () => {
    // FH, 3K and Chance open, 3 turns left, T 5: endgameT 0.2 → T 1, cutoff 3: FH (25) alone; endgameT 1 → cutoff 15: all three
    const c = onlyOpen('fullHouse', 'threeOfAKind', 'chance');
    const late = (endgameT: number) => bot({ temperature: 5, endgameT }).decide({ ...view('3 3 3 5 5', 3, c), turnsLeft: 3 }, draws(0.9999));
    expect(late(0.2).action).toEqual({ kind: 'score', box: 'fullHouse' });
    expect(late(1).action).not.toEqual({ kind: 'score', box: 'fullHouse' });
  });

  it('no streams: no randomness, whatever T', () => {
    expect(bot({ temperature: 5 }).decide(view('3 3 3 5 5', 3)).action).toEqual({ kind: 'score', box: 'fullHouse' });
  });

  it('horizon 0: the target box is the choice — a near-equal target, then its dice', () => {
    // 5 5 5 6 6: 3K 27 and Chance 27 tie, FH 25; Chance's dice are all five → it scores Chance
    const rookie = bot({ horizon: 0, temperature: 4, tieBreak: ['threeOfAKind'] });
    const v = view('5 5 5 6 6', 1);
    expect(rookie.decide(v, draws(0)).action).toEqual({ kind: 'hold', mask: 0b00111 }); // 3K: keep the fives
    expect(rookie.decide(v, draws(0.6)).action).toEqual({ kind: 'score', box: 'chance' });
  });

  it('the close-out is never random', () => {
    const lastTurn = card(classicRules, Object.fromEntries(classicRules.boxes.filter((b) => b !== 'chance').map((b) => [b, 10])));
    const done = card(classicRules, Object.fromEntries(classicRules.boxes.map((b) => [b, b === 'chance' ? 20 : 10])));
    const v: BotView = { ...view('6 6 6 6 1', 1, lastTurn), turnsLeft: 1, opponents: [done] };
    expect(bot({ tableAwareness: 1, temperature: 5 }).decide(v, draws(0.9999)).action).toEqual({ kind: 'score', box: 'chance' });
  });
});

describe('R5 — layer 3 in the decision: a quirk fires with its p (§8.8)', () => {
  const streams = (quirkDraw: number) => ({
    choice: { nextUint32: () => 0 },
    quirk: { nextUint32: () => Math.floor(quirkDraw * 0x1_0000_0000) },
  });
  // Lenny's "sixes are lucky" alone, p 0.4: after roll 1 with two sixes
  const lucky = (p: number) => bot({ quirks: [{ id: 'lekha.luckySixes', p }] });

  it('a draw below p: the quirk’s action; at or above: the bot’s own decision', () => {
    const v = view('6 2 6 4 1', 1);
    expect(lucky(0.4).decide(v, streams(0.39)).action).toEqual({ kind: 'hold', mask: 0b00101 });
    const own = lucky(0).decide(v, streams(0)).action;
    expect(lucky(0.4).decide(v, streams(0.41)).action).toEqual(own);
    expect(own).not.toEqual({ kind: 'hold', mask: 0b00101 });
  });

  it('a quirk that changes a parameter re-decides with it: Frank misses the flush', () => {
    // Color, horizon 0 is not needed: Blue Flush and Chance open, 1b 2b 3b 4b 6g, last roll
    const c = card(colorRules, Object.fromEntries(colorRules.boxes.filter((b) => b !== 'blueFlush' && b !== 'chance').map((b) => [b, 0])));
    const v: BotView = { rules: colorRules, dice: roll('1b 2b 3b 4b 6g'), rollsUsed: 2, card: c, turnsLeft: 2, opponents: [] };
    const frank = (p: number) => new Bot({ id: 'f', homeMode: null, tier: BASIC, base: { ...plain, horizon: 1, quirks: [{ id: 'fedor.missedFlush', p }] } }, colorRules, zero);
    // aware: hold the four blues for the flush; blind to colour: keep going for Chance
    expect(frank(0).decide(v, streams(0)).action).toEqual({ kind: 'hold', mask: 0b01111 });
    expect(frank(0.5).decide(v, streams(0.1)).action).not.toEqual({ kind: 'hold', mask: 0b01111 });
  });

  it('never at a close-out', () => {
    const lastTurn = card(classicRules, Object.fromEntries(classicRules.boxes.filter((b) => b !== 'chance').map((b) => [b, 10])));
    const done = card(classicRules, Object.fromEntries(classicRules.boxes.map((b) => [b, b === 'chance' ? 20 : 10])));
    const v: BotView = { ...view('6 6 6 6 1', 1, lastTurn), turnsLeft: 1, opponents: [done] };
    const b = bot({ tableAwareness: 1, quirks: [{ id: 'lekha.luckySixes', p: 1 }] });
    expect(b.decide(v, streams(0)).action).toEqual({ kind: 'score', box: 'chance' });
  });
});

describe('R6 — every decision says why (§8.9)', () => {
  const draws = (choice: number, quirk = 0.9999) => ({
    choice: { nextUint32: () => Math.floor(choice * 0x1_0000_0000) },
    quirk: { nextUint32: () => Math.floor(quirk * 0x1_0000_0000) },
  });

  it('a score: its box the target; regret, the best U minus the chosen one’s', () => {
    // T 4: FH 25 best, a draw near 1 takes Chance 19 — regret 6
    const d = bot({ temperature: 4 }).decide(view('3 3 3 5 5', 3), draws(0.9999));
    expect(d.action).toEqual({ kind: 'score', box: 'chance' });
    expect(d.reason).toEqual({ targetBoxes: ['chance'], bonusEffect: 0, tableEffect: 0 });
    expect(d.randomness).toEqual({ regret: 6 });
  });

  it('an upper box: its bonus effect (§8.3’s term)', () => {
    // Sixes 18 lifts the bonus chance from 0.5 to 1 with bonusW 1: + 35 × 0.5
    const tables: BotTables = { reserve: () => 0, pBonus: (_open, total) => (total >= 18 ? 1 : 0.5) };
    const d = bot({ bonusW: 1 }, tables).decide(view('6 6 6 1 2', 3, onlyOpen('sixes', 'chance')));
    expect(d.action).toEqual({ kind: 'score', box: 'sixes' });
    expect(d.reason.bonusEffect).toBe(17.5);
  });

  it('a hold: the boxes it aims at', () => {
    // Yacht and Chance open, 6 6 6 6 5, one roll left — holding the sixes aims at Chance (5/6) only
    const d = bot({}).decide(view('6 6 6 6 5', 2, onlyOpen('yacht', 'chance')));
    expect(d.action).toEqual({ kind: 'hold', mask: 0b01111 });
    expect(d.reason.targetBoxes).toEqual(['chance']);
  });

  it('the standings’ λ adjustment', () => {
    const mine = onlyOpen('yacht', 'chance');
    const rival = card(classicRules, { ...Object.fromEntries(classicRules.boxes.filter((b) => b !== 'yacht' && b !== 'chance').map((b) => [b, 0])), chance: 20 });
    const d = bot({ tableAwareness: 1 }).decide({ ...view('6 6 6 6 5', 2, mine), opponents: [rival] });
    expect(d.reason.tableEffect).toBeCloseTo(0.2, 12);
  });

  it('a quirk that fired, by id; the match’s mood', () => {
    const lucky = bot({ quirks: [{ id: 'lekha.luckySixes', p: 0.4 }] });
    const d = lucky.decide(view('6 2 6 4 1', 1), draws(0, 0.1));
    expect(d.randomness.quirk).toBe('lekha.luckySixes');
    expect(d.mood).toEqual(lucky.mood);
    expect(lucky.decide(view('6 2 6 4 1', 1), draws(0, 0.9)).randomness.quirk).toBeUndefined();
  });
});

describe('R5, R6 — a quirk at every horizon, and what each decision lists', () => {
  const streams = (choice: number, quirk = 0) => ({
    choice: { nextUint32: () => Math.floor(choice * 0x1_0000_0000) },
    quirk: { nextUint32: () => Math.floor(quirk * 0x1_0000_0000) },
  });

  it('horizon 1, a forced box: Mrs. Pemberton scores Four of a Kind instead of rolling for the Yacht', () => {
    const v = view('4 4 4 4 2', 2);
    const own = bot({ horizon: 1 }).decide(v);
    expect(own.action.kind).toBe('hold');
    const d = bot({ horizon: 1, quirks: [{ id: 'zina.yachtFrivolous', p: 1 }] }).decide(v, streams(0));
    expect(d.action).toEqual({ kind: 'score', box: 'fourOfAKind' });
    expect(d.value).toBe(18);
    expect(d.randomness.quirk).toBe('zina.yachtFrivolous');
    expect(d.randomness.regret).toBeCloseTo(own.value - 18, 12);
    // Four of a Kind written: the quirk's Fours (16), not the best box to score (Three of a Kind 18)
    const fours = bot({ horizon: 1, quirks: [{ id: 'zina.yachtFrivolous', p: 1 }] }).decide(view('4 4 4 4 2', 2, card(classicRules, { fourOfAKind: 0 })), streams(0));
    expect(fours.action).toEqual({ kind: 'score', box: 'fours' });
    // step 029: with a temperature, Fours 16 is within layer 1's window — and dominated by holding the
    // four 4s (never below 16 in Fours, more elsewhere). The quirk's choice is kept all the same:
    // a quirk's decision is its own, not judged (D-038)
    const warm = bot({ horizon: 1, temperature: 4, quirks: [{ id: 'zina.yachtFrivolous', p: 1 }] });
    expect(warm.decide(view('4 4 4 4 2', 2, card(classicRules, { fourOfAKind: 0 })), streams(0)).action).toEqual({ kind: 'score', box: 'fours' });
  });

  it('a forced hold that is not the best: its regret, the best U minus its own', () => {
    const v = view('6 2 6 4 1', 1);
    const own = bot({}).decide(v);
    const d = bot({ quirks: [{ id: 'lekha.luckySixes', p: 1 }] }).decide(v, streams(0));
    expect(d.action).toEqual({ kind: 'hold', mask: 0b00101 });
    expect(d.randomness.regret).toBeGreaterThan(0);
    expect(d.randomness.regret).toBeCloseTo(own.value - d.value, 12);
  });

  it('a forced action that is also the best: taken, not drawn — regret 0', () => {
    // 6 6 6 1 2 after roll 1: keeping the sixes is the best and the quirk's hold; T 5 and a draw near 1 take another
    const v = view('6 6 6 1 2', 1);
    expect(bot({ temperature: 5 }).decide(v, streams(0.9999, 0.9999)).action).not.toEqual({ kind: 'hold', mask: 0b00111 });
    const d = bot({ temperature: 5, quirks: [{ id: 'lekha.luckySixes', p: 1 }] }).decide(v, streams(0.9999));
    expect(d.action).toEqual({ kind: 'hold', mask: 0b00111 });
    expect(d.randomness.regret).toBe(0);
  });

  it('horizon 0, a forced hold: Timmy keeps the colour, aiming at his best box', () => {
    // 1r 2r 3r 4g 6b: the best box is the Small Straight (30); the quirk keeps the reds
    const d = bot({ horizon: 0, stopValue: 40, quirks: [{ id: 'tema.colourful', p: 1 }] }, zero, colorRules).decide(
      view('1r 2r 3r 4g 6b', 1, card(colorRules)),
      streams(0),
    );
    expect(d.action).toEqual({ kind: 'hold', mask: 0b00111 });
    expect(d.value).toBe(30);
    expect(d.alternatives).toEqual([]);
    expect(d.reason.targetBoxes).toEqual(['smallStraight']);
    expect(d.randomness).toEqual({ regret: 0, quirk: 'tema.colourful' });
  });

  it('horizon 0, a forced box is scored at once, though its dice are not all five', () => {
    // Four of a Kind written: 4 4 4 4 2 — Three of a Kind and Chance 18 lead, the quirk takes Fours 16
    const v = view('4 4 4 4 2', 2, card(classicRules, { fourOfAKind: 0 }));
    const d = bot({ horizon: 0, temperature: 4, quirks: [{ id: 'zina.yachtFrivolous', p: 1 }] }).decide(v, streams(0.9999));
    expect(d.action).toEqual({ kind: 'score', box: 'fours' });
    expect(d.randomness).toEqual({ regret: 2, quirk: 'zina.yachtFrivolous' });
  });

  it('horizon 0, a forced box that is also the best: taken, not drawn — Timmy’s Chance', () => {
    // 1 1 2 3 5: Chance 12 is the best box, and below 15
    const v = view('1 1 2 3 5', 1);
    const timmy = (quirks: ProfileParams['quirks']) => bot({ horizon: 0, temperature: 4, quirks });
    expect(timmy([]).decide(v, streams(0.9999)).action).not.toEqual({ kind: 'score', box: 'chance' });
    const d = timmy([{ id: 'tema.chanceJustInCase', p: 1 }]).decide(v, streams(0.9999));
    expect(d.action).toEqual({ kind: 'score', box: 'chance' });
    expect(d.randomness).toEqual({ regret: 0, quirk: 'tema.chanceJustInCase' });
  });

  it('horizon 0 lists the next three boxes beside a score, nothing beside a hold, which aims at its target', () => {
    // 5 5 5 6 6: Three of a Kind 27 and Chance 27, Full House 25, Fives 15
    const rookie = bot({ horizon: 0, temperature: 4, tieBreak: ['threeOfAKind'] });
    const v = view('5 5 5 6 6', 1);
    const held = rookie.decide(v, streams(0));
    expect(held.alternatives).toEqual([]);
    expect(held.reason.targetBoxes).toEqual(['threeOfAKind']);
    const scored = rookie.decide(v, streams(0.6));
    expect(scored.action).toEqual({ kind: 'score', box: 'chance' });
    expect(scored.alternatives.map((a) => a.action)).toEqual([
      { kind: 'score', box: 'threeOfAKind' },
      { kind: 'score', box: 'fullHouse' },
      { kind: 'score', box: 'fives' },
    ]);
  });

  it('never "hold all five": a Yacht in hand, T so small that only a tie would be a candidate', () => {
    expect(bot({ temperature: 0.1 }).decide(view('6 6 6 6 6', 1), streams(0.9999, 0.9999)).action).toEqual({ kind: 'score', box: 'yacht' });
  });

  it('the standings’ λ adjustment is the change, whatever λ starts from', () => {
    const mine = onlyOpen('yacht', 'chance');
    const rival = card(classicRules, { ...Object.fromEntries(classicRules.boxes.filter((b) => b !== 'yacht' && b !== 'chance').map((b) => [b, 0])), chance: 20 });
    const d = bot({ tableAwareness: 1, risk: 0.1 }).decide({ ...view('6 6 6 6 5', 2, mine), opponents: [rival] });
    expect(d.reason.tableEffect).toBeCloseTo(0.2, 12);
  });
});
