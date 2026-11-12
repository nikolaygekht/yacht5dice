import { describe, expect, it } from 'vitest';
import { DiceSet } from '../../../src/dice/DiceSet';
import { RuleViolation } from '../../../src/rules/RuleViolation';
import { roll } from '../../support/dice';

describe('DiceSet', () => {
  it('holds the five dice it was rolled with, in order', () => {
    const set = new DiceSet(roll('1r 2g 3b 4r 5g'));
    expect(set.values).toEqual(roll('1r 2g 3b 4r 5g'));
    expect(set.get(2).value).toEqual({ face: 3, color: 2 });
  });

  it('values follow what the dice do', () => {
    const set = new DiceSet(roll('1 2 3 4 5'));
    set.get(4).land({ face: 6, color: 2 });
    expect(set.values[4]).toEqual({ face: 6, color: 2 });
  });

  it('knows when all five are held', () => {
    const set = new DiceSet(roll('1 2 3 4 5'));
    set.get(0).hold();
    set.get(1).hold();
    set.get(2).hold();
    set.get(3).hold();
    expect(set.allHeld).toBe(false);
    set.get(4).hold();
    expect(set.allHeld).toBe(true);
  });

  it('lock locks every die', () => {
    const set = new DiceSet(roll('1 2 3 4 5'));
    set.lock();
    for (const i of [0, 1, 2, 3, 4] as const) {
      expect(set.get(i).canHold).toBe(false);
    }
    expect(() => set.get(3).hold()).toThrow(RuleViolation);
  });
});
