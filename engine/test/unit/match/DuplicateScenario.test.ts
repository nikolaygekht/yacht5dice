import { describe, expect, it } from 'vitest';
import { DIE_INDEXES } from '../../../src/dice/DiceSet';
import type { DiceSource } from '../../../src/dice/DiceSource';
import { DuplicateScenario } from '../../../src/match/DuplicateScenario';
import { text } from '../../support/dice';

/** S[t][1..3][0..4] as `source` gives it, rolls separated by `|`. */
const turn = (source: DiceSource) =>
  ([1, 2, 3] as const).map((k) => DIE_INDEXES.map((i) => text(source.dieFor(k, i))).join(' ')).join(' | ');

describe('M3 — the Duplicate scenario (§7.3)', () => {
  // From sfc32_oracle.py: the scenario is sfc32(deriveSeed(seed, PURPOSE.scenario)), drawn turn by
  // turn, roll by roll, position by position.
  it.each([
    [42, '6g 3r 6b 5g 1r | 3g 4b 2b 2b 5b | 2g 2g 5r 6r 6r'],
    [20261112, '1g 5b 5g 6r 2b | 2r 5b 3r 3b 2g | 6b 1b 4g 2r 4r'],
  ])('seed %i: turn 1 is the known S[1][k][i]', (seed, expected) => {
    expect(turn(new DuplicateScenario(seed, 13).sourceFor(0, 1))).toBe(expected);
  });

  it('every seat gets the same dice for a turn, whatever it asked for before', () => {
    const scenario = new DuplicateScenario(42, 13);
    const first = turn(scenario.sourceFor(0, 1));
    scenario.sourceFor(1, 1).dieFor(3, 4);
    expect(turn(scenario.sourceFor(1, 1))).toBe(first);
  });

  it('each turn has its own dice, the last included', () => {
    const scenario = new DuplicateScenario(42, 17);
    const turns = new Set(Array.from({ length: 17 }, (_, t) => turn(scenario.sourceFor(0, t + 1))));
    expect(turns.size).toBe(17);
  });

  it('a round outside the match has no dice', () => {
    const scenario = new DuplicateScenario(42, 13);
    expect(() => scenario.sourceFor(0, 0)).toThrow(RangeError);
    expect(() => scenario.sourceFor(0, 14)).toThrow(RangeError);
  });
});
