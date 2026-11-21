import { describe, expect, it } from 'vitest';
import { buildSpace } from '../../../src/bot/diceSpace';
import { targetBoxes } from '../../../src/bot/explain';
import { faceCount } from '../../../src/dice/combinations';
import type { BoxId } from '../../../src/rules/boxes';
import { roll } from '../../support/dice';

const classic = buildSpace('classic');
/** The best box of each five dice: Sixes with three or more sixes, else Chance. */
const best: BoxId[] = [];
for (const k of classic.full) best[k] = faceCount(classic.roll(k), 6) >= 3 ? 'sixes' : 'chance';

describe('R6 — what a hold aims at: the best boxes one roll from it, by probability (§8.9)', () => {
  it('four sixes held: always three or more — Sixes alone', () => {
    expect(targetBoxes(classic, roll('6 6 6 6 1'), 0b01111, best)).toEqual(['sixes']);
  });

  it('two sixes held, three dice rolled: a six among them 1 − (5/6)³ = 42.1% — Chance first, then Sixes', () => {
    expect(targetBoxes(classic, roll('6 6 1 2 3'), 0b00011, best)).toEqual(['chance', 'sixes']);
  });

  it('a box under 20% is not a target', () => {
    // one six held, four rolled: two or more sixes among four 1 − (5/6)⁴ − 4(1/6)(5/6)³ = 13.2%
    expect(targetBoxes(classic, roll('6 1 2 3 4'), 0b00001, best)).toEqual(['chance']);
  });
});

describe('R6 — targets in order of probability, whatever order they were found in', () => {
  it('the same split with the names swapped: the likelier first either way', () => {
    // two sixes held: three or more sixes 42.1%, fewer 57.9% — named the other way round
    const swapped: BoxId[] = [];
    for (const k of classic.full) swapped[k] = faceCount(classic.roll(k), 6) >= 3 ? 'chance' : 'sixes';
    expect(targetBoxes(classic, roll('6 6 1 2 3'), 0b00011, swapped)).toEqual(['sixes', 'chance']);
  });

  it('found least likely first, listed most likely first', () => {
    // three sixes held, two rolled: an ace among them 1 − (5/6)² = 30.6% (the outcomes met first), none 69.4%
    const byAce: BoxId[] = [];
    for (const k of classic.full) byAce[k] = faceCount(classic.roll(k), 1) >= 1 ? 'aces' : 'chance';
    expect(targetBoxes(classic, roll('6 6 6 2 3'), 0b00111, byAce)).toEqual(['chance', 'aces']);
  });
});
