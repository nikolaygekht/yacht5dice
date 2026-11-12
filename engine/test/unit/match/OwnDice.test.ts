import { describe, expect, it } from 'vitest';
import type { DiceSource } from '../../../src/dice/DiceSource';
import type { DiceSupply } from '../../../src/match/DiceSupply';
import { OwnDice } from '../../../src/match/OwnDice';
import { text } from '../../support/dice';

const draw = (source: DiceSource, n: number) =>
  Array.from({ length: n }, (_, i) => text(source.dieFor(1, (i % 5) as 0))).join(' ');

// From sfc32_oracle.py: each seat's stream is sfc32(deriveSeed(42, PURPOSE.dice, seat)).
const SEAT_0 = '6r 2b 6b 1g 1g 4g 5b 1b 3b 2r';
const SEAT_1 = '4b 3r 5r 3r 6g 5r 6b 2r 3g 2r';

/** Through the seam, as the match asks: seat and round. */
const ownDice = (seed: number, seats: number): DiceSupply => new OwnDice(seed, seats);

describe('M4 — own dice: each seat its own stream (§7.1, §7.2)', () => {
  it('each seat draws its own known dice', () => {
    const dice = ownDice(42, 2);
    expect(draw(dice.sourceFor(0, 1), 10)).toBe(SEAT_0);
    expect(draw(dice.sourceFor(1, 1), 10)).toBe(SEAT_1);
  });

  it("one seat's draws do not move another seat's dice", () => {
    const dice = ownDice(42, 2);
    draw(dice.sourceFor(0, 1), 100);
    expect(draw(dice.sourceFor(1, 1), 10)).toBe(SEAT_1);
  });

  it("a seat's stream runs on from round to round", () => {
    const dice = ownDice(42, 2);
    expect(draw(dice.sourceFor(0, 1), 5) + ' ' + draw(dice.sourceFor(0, 2), 5)).toBe(SEAT_0);
  });

  it('a seat the match does not have has no dice', () => {
    expect(() => ownDice(42, 2).sourceFor(2, 1)).toThrow(RangeError);
  });
});
