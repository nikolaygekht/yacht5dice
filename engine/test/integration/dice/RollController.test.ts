import { describe, expect, it } from 'vitest';
import type { DiceSource, RollNumber } from '../../../src/dice/DiceSource';
import type { DieIndex } from '../../../src/dice/DiceSet';
import { RollController } from '../../../src/dice/RollController';
import { RandomDiceSource } from '../../../src/random/RandomDiceSource';
import { createRng } from '../../../src/random/rng';
import { roll, scriptedSource } from '../../support/dice';
import { violation } from '../../support/violation';

describe('a turn of rolls (§2.1, §2.3)', () => {
  it('before the first roll there are no dice', () => {
    const turn = new RollController(scriptedSource('1 2 3 4 5'));
    expect(turn.dice).toBe(null);
    expect(turn.rollsUsed).toBe(0);
    expect(turn.canRoll).toBe(true);
  });

  it('roll 1 rolls all five dice, none held', () => {
    const turn = new RollController(scriptedSource('6 1 6 2 6'));
    turn.roll();
    expect(turn.rollsUsed).toBe(1);
    expect(turn.dice?.values).toEqual(roll('6 1 6 2 6'));
    expect(turn.dice?.allHeld).toBe(false);
  });

  it('C3 — a held die keeps its face and colour; the others are rolled again', () => {
    const turn = new RollController(scriptedSource('6r 1g 6b 2r 6g  3b 5r'));
    turn.roll();
    turn.dice?.get(0).hold();
    turn.dice?.get(2).hold();
    turn.dice?.get(4).hold();
    turn.roll();
    expect(turn.dice?.values).toEqual(roll('6r 3b 6b 5r 6g'));
  });

  it('C3 — a released die is rolled again', () => {
    const turn = new RollController(scriptedSource('6 1 6 2 6  3 5  4 4 4'));
    turn.roll();
    turn.dice?.get(0).hold();
    turn.dice?.get(2).hold();
    turn.dice?.get(4).hold();
    turn.roll();
    turn.dice?.get(4).release();
    turn.roll();
    expect(turn.dice?.values.map((d) => d.face)).toEqual([6, 4, 6, 4, 4]);
  });

  it('after roll 3: no more rolls, and holds are final', () => {
    const turn = new RollController(scriptedSource('1 2 3 4 5  1 2 3 4 5  1 2 3 4 5'));
    turn.roll();
    turn.roll();
    turn.roll();
    expect(turn.canRoll).toBe(false);
    expect(turn.dice?.get(0).canHold).toBe(false);
  });

  it('asks the source for each die by roll number and position, in position order', () => {
    // The interaction is the requirement: Duplicate's scenario is the die at (roll, position).
    const asked: [RollNumber, DieIndex][] = [];
    const source: DiceSource = {
      dieFor(rollNumber, index) {
        asked.push([rollNumber, index]);
        return { face: 1, color: 0 };
      },
    };
    const turn = new RollController(source);
    turn.roll();
    turn.dice?.get(1).hold();
    turn.dice?.get(3).hold();
    turn.roll();
    expect(asked).toEqual([
      [1, 0], [1, 1], [1, 2], [1, 3], [1, 4],
      [2, 0], [2, 2], [2, 4],
    ]);
  });

  it('C4 — with random dice, the same seed and the same holds give the same turn', () => {
    const play = () => {
      const turn = new RollController(new RandomDiceSource(createRng(77)));
      turn.roll();
      turn.dice?.get(1).hold();
      turn.roll();
      turn.dice?.get(3).hold();
      turn.roll();
      return turn.dice?.values;
    };
    const first = play();
    expect(first).toHaveLength(5);
    expect(play()).toEqual(first);
  });
});

describe('C2 — illegal rolls are refused and change nothing (§2.2)', () => {
  it('a fourth roll', () => {
    const source = scriptedSource('1 2 3 4 5  1 2 3 4 5  1 2 3 4 5  6 6 6 6 6');
    const turn = new RollController(source);
    turn.roll();
    turn.roll();
    turn.roll();
    const before = turn.dice?.values;
    expect(violation(() => turn.roll())).toBe('rollLimit');
    expect(turn.rollsUsed).toBe(3);
    expect(turn.dice?.values).toEqual(before);
    expect(source.left).toBe(5);
  });

  it('a roll with all five dice held', () => {
    const turn = new RollController(scriptedSource('1 2 3 4 5  6 6 6 6 6'));
    turn.roll();
    for (const i of [0, 1, 2, 3, 4] as const) turn.dice?.get(i).hold();
    expect(turn.canRoll).toBe(false);
    expect(violation(() => turn.roll())).toBe('allHeld');
    expect(turn.rollsUsed).toBe(1);
    expect(turn.dice?.values).toEqual(roll('1 2 3 4 5'));
  });

  it('holding or releasing after the last roll', () => {
    const turn = new RollController(scriptedSource('1 2 3 4 5  1 2 3 4  1 2 3 4'));
    turn.roll();
    turn.dice?.get(0).hold();
    turn.roll();
    turn.roll();
    expect(violation(() => turn.dice?.get(1).hold())).toBe('dieLocked');
    expect(violation(() => turn.dice?.get(0).release())).toBe('dieLocked');
    expect(turn.dice?.get(1).held).toBe(false);
    expect(turn.dice?.get(0).held).toBe(true);
  });
});
