import { describe, expect, it } from 'vitest';
import type { Face, Roll } from '../../../src/dice/Die';
import {
  colorCount,
  faceCount,
  isColorFullHouse,
  isColorYacht,
  isFlush,
  isFullHouse,
  isYacht,
  longestRun,
  maxFaceCount,
  sum,
} from '../../../src/dice/combinations';
import { roll } from '../../support/dice';

// Canonical definitions: GAME-DESIGN §3.

describe('counts and sums', () => {
  it('counts dice per face and per colour', () => {
    const r = roll('3r 3g 5b 3r 6r');
    expect(faceCount(r, 3)).toBe(3);
    expect(faceCount(r, 4)).toBe(0);
    expect(maxFaceCount(r)).toBe(3);
    expect(colorCount(r, 0)).toBe(3);
    expect(colorCount(r, 1)).toBe(1);
    expect(colorCount(r, 2)).toBe(1);
  });

  it('sums the faces', () => {
    expect(sum(roll('1 2 3 4 6'))).toBe(16);
  });

  it('measures the longest run of consecutive faces', () => {
    expect(longestRun(roll('1 2 3 5 6'))).toBe(3); // §3's own example
    expect(longestRun(roll('2 3 4 5 2'))).toBe(4);
    expect(longestRun(roll('6 5 4 3 2'))).toBe(5);
    expect(longestRun(roll('4 4 4 4 4'))).toBe(1);
    expect(longestRun(roll('1 3 5 1 3'))).toBe(1);
  });
});

describe('combinations', () => {
  it('Yacht: five of one face', () => {
    expect(isYacht(roll('2 2 2 2 2'))).toBe(true);
    expect(isYacht(roll('2 2 2 2 3'))).toBe(false);
  });

  it('Full House: exactly three of one face and two of another — a Yacht is not one', () => {
    expect(isFullHouse(roll('3 3 3 5 5'))).toBe(true);
    expect(isFullHouse(roll('5 3 5 3 3'))).toBe(true);
    expect(isFullHouse(roll('3 3 3 3 5'))).toBe(false);
    expect(isFullHouse(roll('3 3 5 5 6'))).toBe(false);
    expect(isFullHouse(roll('3 3 3 3 3'))).toBe(false);
  });

  it('Flush (c): all five dice of colour c', () => {
    expect(isFlush(roll('1b 3b 3b 5b 6b'), 2)).toBe(true);
    expect(isFlush(roll('1b 3b 3b 5b 6b'), 0)).toBe(false);
    expect(isFlush(roll('1b 3b 3b 5b 6g'), 2)).toBe(false);
  });

  it('Color Full House: three of one colour, two of another — values do not matter, a flush is not one', () => {
    expect(isColorFullHouse(roll('1r 2r 3r 4g 6g'))).toBe(true);
    expect(isColorFullHouse(roll('1b 2g 3b 4g 6b'))).toBe(true);
    expect(isColorFullHouse(roll('1r 2r 3r 4r 6g'))).toBe(false);
    expect(isColorFullHouse(roll('1r 2r 3r 4g 6b'))).toBe(false);
    expect(isColorFullHouse(roll('1r 2r 3r 4r 6r'))).toBe(false);
  });

  it('Color Yacht: a Yacht with all five dice the same colour', () => {
    expect(isColorYacht(roll('6g 6g 6g 6g 6g'))).toBe(true);
    expect(isColorYacht(roll('6g 6g 6g 6g 6r'))).toBe(false);
    expect(isColorYacht(roll('6g 6g 6g 6g 5g'))).toBe(false);
  });
});

describe('independent oracle: all 7,776 rolls of five dice', () => {
  // Textbook counts, confirmed by a separate brute force in Python (step 002 PLAN.md).
  const faces: readonly Face[] = [1, 2, 3, 4, 5, 6];
  const all: Roll[] = [];
  for (const a of faces)
    for (const b of faces)
      for (const c of faces)
        for (const d of faces)
          for (const e of faces) {
            const die = (face: Face) => ({ face, color: 0 }) as const;
            all.push([die(a), die(b), die(c), die(d), die(e)]);
          }
  const count = (test: (r: Roll) => boolean) => all.filter(test).length;

  it('has every roll once', () => {
    expect(all).toHaveLength(7776);
  });

  it('counts each combination as the textbook does', () => {
    expect(count(isYacht)).toBe(6);
    expect(count((r) => longestRun(r) === 5)).toBe(240);
    expect(count(isFullHouse)).toBe(300);
    expect(count((r) => maxFaceCount(r) >= 4)).toBe(156);
    expect(count((r) => maxFaceCount(r) >= 3)).toBe(1656);
    expect(count((r) => longestRun(r) >= 4)).toBe(1200);
  });
});
