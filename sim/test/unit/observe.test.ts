import { describe, expect, it } from 'vitest';
import { classicRules, Scorecard, type BoxId } from '@yacht/engine';
import { observe, snapshot, type Snapshot } from '../../src/observe';

/** A finished Classic card: upper 74 (bonus made), Yacht 0. */
function finalCard(): Scorecard {
  const c = new Scorecard(classicRules);
  const scores: Partial<Record<BoxId, number>> = {
    aces: 3, twos: 6, threes: 9, fours: 12, fives: 20, sixes: 24,
    threeOfAKind: 20, fourOfAKind: 0, fullHouse: 25, smallStraight: 30, largeStraight: 0, yacht: 0, chance: 22,
  };
  for (const [box, s] of Object.entries(scores) as [BoxId, number][]) c.write(box, s);
  return c;
}

const allBut = (...written: BoxId[]) => classicRules.boxes.filter((b) => !written.includes(b));

describe('S3 — what a match tells the tables (§10.1)', () => {
  // after turn 1: Chance written; after turn 2: Sixes; after turn 12: only Yacht open; after 13: none
  const snapshots: Snapshot[] = [
    { turnsAfter: 12, open: allBut('chance'), openUpper: 0b111111, upperTotal: 0 },
    { turnsAfter: 11, open: allBut('chance', 'sixes'), openUpper: 0b011111, upperTotal: 24 },
    { turnsAfter: 1, open: ['yacht'], openUpper: 0, upperTotal: 74 },
    { turnsAfter: 0, open: [], openUpper: 0, upperTotal: 74 },
  ];
  const o = observe(classicRules, snapshots, finalCard());

  it('Reserve: each box open after a turn, at turnsLeft = turns after + 1, with the points it ends with', () => {
    // 12 open after turn 1, 11 after turn 2, Yacht after turn 12, none after the last
    expect(o.reserve).toHaveLength(12 + 11 + 1);
    expect(o.reserve).toContainEqual({ box: 'fives', turnsLeft: 13, points: 20 });
    expect(o.reserve).toContainEqual({ box: 'sixes', turnsLeft: 13, points: 24 });
    expect(o.reserve).not.toContainEqual({ box: 'sixes', turnsLeft: 12, points: 24 });
    // a zero it was later sacrificed with counts too
    expect(o.reserve).toContainEqual({ box: 'largeStraight', turnsLeft: 12, points: 0 });
    expect(o.reserve).toContainEqual({ box: 'yacht', turnsLeft: 2, points: 0 });
  });

  it('UpperTable: the start and each upper state below the threshold, once a match, with whether the bonus was made', () => {
    // the start (all open, 0) — and after turn 1 the same state again: counted once
    expect(o.upper).toEqual([
      { openUpper: 0b111111, upperTotal: 0, made: true },
      { openUpper: 0b011111, upperTotal: 24, made: true },
    ]);
  });

  it('an upper total at the threshold is the bonus made — no UpperTable cell for it', () => {
    const at63: Snapshot[] = [{ turnsAfter: 5, open: ['sixes'], openUpper: 0b100000, upperTotal: 63 }];
    expect(observe(classicRules, at63, finalCard()).upper).toEqual([{ openUpper: 0b111111, upperTotal: 0, made: true }]);
  });

  it('a snapshot reads the card after a turn', () => {
    const c = new Scorecard(classicRules);
    c.write('twos', 8);
    c.write('chance', 21);
    expect(snapshot(c, 11)).toEqual({ turnsAfter: 11, open: allBut('twos', 'chance'), openUpper: 0b111101, upperTotal: 8 });
  });
});
