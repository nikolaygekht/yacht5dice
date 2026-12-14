import { describe, expect, it } from 'vitest';
import { buildSpace } from '../../../src/bot/diceSpace';
import { Judge, undominated, type Candidate, type Prospect } from '../../../src/bot/dominance';
import { faceCount } from '../../../src/dice/combinations';
import { roll } from '../../support/dice';

const classic = buildSpace('classic');
/** The value of five dice: Fives, 5 × the fives (§3). */
const fives = new Float64Array(classic.count);
for (const k of classic.full) fives[k] = 5 * faceCount(classic.roll(k), 5);

const dice = roll('5 5 3 3 1');
const hold = (mask: number): Prospect => ({ kind: 'hold', held: classic.held(dice, mask) });
const certain = (value: number): Prospect => ({ kind: 'certain', value });
const keep55 = hold(0b00011);
const keep553 = hold(0b00111);

describe('Judge — outcomes one reroll from a hold, exact', () => {
  it('keeping 5 5 and rolling three: 10 + 5 × Binomial(3, 1/6)', () => {
    const o = new Judge(classic, fives).outcomes(classic.held(dice, 0b00011));
    expect([...o.values]).toEqual([10, 15, 20, 25]);
    expect([...o.probs].map((p) => p * 216)).toEqual([125, 75, 15, 1].map((n) => expect.closeTo(n, 9)));
  });

  it('keeping all five: certain', () => {
    const o = new Judge(classic, fives).outcomes(classic.held(dice, 0b11111));
    expect([...o.values]).toEqual([10]);
    expect([...o.probs]).toEqual([1]);
  });

  it('the least and the most reached: 5 5 kept 10 to 25, 5 5 3 kept 10 to 20, nothing kept 0 to 25', () => {
    const judge = new Judge(classic, fives);
    expect(judge.range(keep55)).toEqual([10, 25]);
    expect(judge.range(keep553)).toEqual([10, 20]);
    expect(judge.range(hold(0))).toEqual([0, 25]);
    for (const mask of [0b00001, 0b00110, 0b11000]) {
      const o = judge.outcomes(classic.held(dice, mask));
      expect(judge.range(hold(mask))).toEqual([o.values[0], o.values[o.values.length - 1]]);
    }
  });
});

describe('Judge — first-order stochastic dominance, strict somewhere (D-037)', () => {
  const judge = new Judge(classic, fives);

  it('for Fives, 5 5 and three rolled dominate 5 5 3 and two rolled (D-036), not the other way', () => {
    expect(judge.dominates(keep55, keep553)).toBe(true);
    expect(judge.dominates(keep553, keep55)).toBe(false);
  });

  it('5 5 and three rolled dominate scoring 10 now; 10 now does not dominate them', () => {
    expect(judge.dominates(keep55, certain(10))).toBe(true);
    expect(judge.dominates(certain(10), keep55)).toBe(false);
  });

  it('a certain 25 dominates 5 5 and three rolled (never more than 25, mostly less)', () => {
    expect(judge.dominates(certain(25), keep55)).toBe(true);
  });

  it('crossing tails dominate neither way: one 5 kept (5 to 25) against a sure 10', () => {
    expect(judge.dominates(hold(0b00001), certain(10))).toBe(false);
    expect(judge.dominates(certain(10), hold(0b00001))).toBe(false);
  });

  it('nothing dominates itself; values a rounding apart are one value', () => {
    expect(judge.dominates(keep55, keep55)).toBe(false);
    expect(judge.dominates(certain(10), certain(10))).toBe(false);
    expect(judge.dominates(certain(10 + 1e-12), certain(10))).toBe(false);
  });
});

// step 029 (mutation): undominated() as its comment states it, over a judge that says what dominates
// what — the Judge's verdicts are tested above; here, who is judged and who drops.
describe('undominated — the options layer 1 may choose (D-037, D-038)', () => {
  type Option = Candidate & { readonly name: string };
  let next = 0;
  const option = (name: string, kind: 'hold' | 'certain', u: number, mu = u): Option => ({
    name,
    u,
    mu,
    prospect: kind === 'hold' ? { kind, held: next++ } : { kind, value: u },
  });
  /** A judge for which exactly `pairs` (dominant, dominated) hold. */
  const judge = (...pairs: [Option, Option][]) =>
    ({ dominates: (a: Prospect, b: Prospect) => pairs.some(([x, y]) => x.prospect === a && y.prospect === b) }) as unknown as Judge;
  const names = (options: readonly Option[]) => options.map((o) => o.name);
  const none = () => false;

  it('a hold is dropped when any option with a larger mean dominates it — a hold or a score', () => {
    const a = option('a', 'hold', 10);
    const b = option('b', 'hold', 9, 8);
    const s = option('s', 'certain', 8.5, 9);
    const c = option('c', 'hold', 8, 7);
    expect(names(undominated([a, b, s, c], 5, judge([a, b], [s, c]), none))).toEqual(['a', 's']);
  });

  it('a score now is dropped only when a hold dominates it: two scores always order (§8.8)', () => {
    const s1 = option('s1', 'certain', 10);
    const s2 = option('s2', 'certain', 9);
    const h = option('h', 'hold', 8, 11);
    const s3 = option('s3', 'certain', 7);
    expect(names(undominated([s1, s2, h, s3], 5, judge([s1, s2], [h, s3]), none))).toEqual(['s1', 's2', 'h']);
  });

  it('only an option with a larger mean dominates', () => {
    const a = option('a', 'hold', 10, 9);
    const b = option('b', 'hold', 9, 9);
    expect(names(undominated([a, b], 5, judge([a, b]), none))).toEqual(['a', 'b']);
  });

  it('the window runs from the best undominated option; below it, options are kept unjudged', () => {
    const top = option('top', 'hold', 12, 6); // dominated: not the window's start
    const a = option('a', 'hold', 10);
    const b = option('b', 'hold', 9, 8); // within 2 of a: judged, dropped
    const c = option('c', 'hold', 7, 6); // below 10 − 2: kept as it is, dominated or not
    const d = option('d', 'hold', 6, 5);
    const j = judge([a, top], [a, b], [a, c], [a, d]);
    expect(names(undominated([top, a, b, c, d], 2, j, none))).toEqual(['a', 'c', 'd']);
  });

  it('the window stays where the best undominated option put it — a second one kept does not lower it', () => {
    const a = option('a', 'hold', 10); // the window: 8 and up
    const b = option('b', 'hold', 9); // undominated, kept
    const c = option('c', 'hold', 7.5, 7); // below 8: unjudged, though a dominates it
    expect(names(undominated([a, b, c], 2, judge([a, c]), none))).toEqual(['a', 'b', 'c']);
  });

  it('an exempt option is kept though dominated — a quirk’s (§9.2)', () => {
    const a = option('a', 'hold', 10);
    const b = option('b', 'hold', 9, 8);
    expect(names(undominated([a, b], 5, judge([a, b]), (o) => o === b))).toEqual(['a', 'b']);
  });
});
