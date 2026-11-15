import { describe, expect, it } from 'vitest';
import { buildSpace, spaceFor, type DiceSpace } from '../../../src/bot/diceSpace';
import type { Roll } from '../../../src/dice/Die';
import { roll, text } from '../../support/dice';

const classic = buildSpace('classic');
const color = buildSpace('color');

/** How many multisets of each size, 0…5 dice. */
const sizes = (space: DiceSpace) => {
  const counts = [0, 0, 0, 0, 0, 0];
  for (let k = 0; k < space.count; k++) counts[space.size(k)]++;
  return counts;
};
const asText = (r: Roll) => r.map(text).join(' ');

describe('C1 — the dice space: multisets of up to five dice over a mode’s faces (§8.4)', () => {
  it('Classic: 6 faces, so 1, 6, 21, 56, 126, 252 multisets of 0…5 dice', () => {
    expect(classic.symbols).toBe(6);
    expect(sizes(classic)).toEqual([1, 6, 21, 56, 126, 252]);
    expect(classic.count).toBe(462);
    expect(classic.full).toHaveLength(252);
  });

  it('Color: 18 faces (value × colour), so 1, 18, 171, 1,140, 5,985, 26,334', () => {
    expect(color.symbols).toBe(18);
    expect(sizes(color)).toEqual([1, 18, 171, 1140, 5985, 26334]);
    expect(color.count).toBe(33649);
    expect(color.full).toHaveLength(26334);
  });

  it('the empty multiset holds no dice; the five-dice ones are those of size 5', () => {
    for (const space of [classic, color]) {
      expect(space.size(space.empty)).toBe(0);
      for (const k of space.full) expect(space.size(k)).toBe(5);
    }
  });

  it('adding a die adds one; two dice in either order reach the same multiset', () => {
    for (const space of [classic, color]) {
      for (let x = 0; x < space.symbols; x++) {
        const one = space.add(space.empty, x);
        expect(space.size(one)).toBe(1);
        for (let y = 0; y < space.symbols; y++) {
          expect(space.add(one, y)).toBe(space.add(space.add(space.empty, y), x));
        }
      }
    }
  });

  it('a hold mask gives the multiset of the held dice — colours count in Color, not in Classic', () => {
    const a = roll('3r 1g 3b 6r 1g');
    const b = roll('3g 1r 3r 6b 1b');
    expect(classic.held(a, 0b11111)).toBe(classic.held(b, 0b11111));
    expect(color.held(a, 0b11111)).not.toBe(color.held(b, 0b11111));
    // the same dice held at other positions: 3r 1g held in a (0, 1) and in another order
    expect(color.held(a, 0b00011)).toBe(color.held(roll('1g 2b 2b 3r 5r'), 0b01001));
    expect(color.held(a, 0)).toBe(color.empty);
    expect(color.size(color.held(a, 0b10101))).toBe(3);
  });

  it('a five-dice multiset as a roll: ascending by face, then red, green, blue; Classic dice are red', () => {
    expect(asText(color.roll(color.held(roll('3b 1g 3r 6r 1g'), 0b11111)))).toBe('1g 1g 3r 3b 6r');
    expect(asText(classic.roll(classic.held(roll('3b 1g 3r 6r 1g'), 0b11111)))).toBe('1r 1r 3r 3r 6r');
    for (const space of [classic, color]) {
      for (const k of space.full) expect(space.held(space.roll(k), 0b11111)).toBe(k);
    }
  });

  it('the sub-multisets of a five-dice multiset are what its 32 masks hold — the whole first, each once', () => {
    for (const [space, dice, count] of [
      [color, roll('1r 1r 2g 3b 3b'), 3 * 2 * 3],
      [color, roll('1r 2r 3r 4r 5r'), 32],
      [color, roll('4g 4g 4g 4g 4g'), 6],
      [classic, roll('1r 1g 2g 3b 3r'), 3 * 2 * 3],
    ] as const) {
      const whole = space.held(dice, 0b11111);
      const subsets = [...space.subsets(whole)];
      expect(subsets).toHaveLength(count);
      expect(subsets[0]).toBe(whole);
      const byMask = new Set([...Array(32).keys()].map((m) => space.held(dice, m)));
      expect(new Set(subsets)).toEqual(byMask);
    }
  });

  it('five dice know their faces alone, their colours alone, and whether they are a Yacht', () => {
    const k = (space: DiceSpace, dice: string) => space.held(roll(dice), 0b11111);
    // the same faces in other colours: one face set, another colour set
    expect(color.faces(k(color, '1r 1g 2b 3r 3b'))).toBe(color.faces(k(color, '3g 1b 2r 1r 3g')));
    expect(color.colours(k(color, '1r 1g 2b 3r 3b'))).not.toBe(color.colours(k(color, '3g 1b 2r 1r 3g')));
    // the same colours on other faces: one colour set
    expect(color.colours(k(color, '1r 1g 2b 3r 3b'))).toBe(color.colours(k(color, '6b 5g 4r 4r 2b')));
    expect(color.faces(k(color, '1r 1g 2b 3r 3b'))).not.toBe(color.faces(k(color, '6b 5g 4r 4r 2b')));
    // 252 face sets and 21 colour sets in Color; Classic has one colour set
    const distinct = (space: DiceSpace, of: (k: number) => number) => new Set([...space.full].map(of)).size;
    expect(distinct(color, (x) => color.faces(x))).toBe(252);
    expect(distinct(color, (x) => color.colours(x))).toBe(21);
    expect(distinct(classic, (x) => classic.faces(x))).toBe(252);
    expect(distinct(classic, (x) => classic.colours(x))).toBe(1);
    // Yachts: five of a face, whatever the colours — 6 × 21 in Color, 6 in Classic
    expect(color.isYacht(k(color, '4r 4g 4b 4r 4r'))).toBe(true);
    expect(color.isYacht(k(color, '4r 4g 4b 4r 5r'))).toBe(false);
    expect([...color.full].filter((x) => color.isYacht(x))).toHaveLength(126);
    expect([...classic.full].filter((x) => classic.isYacht(x))).toHaveLength(6);
  });

  it('spaceFor gives one space per mode, built once', () => {
    expect(spaceFor('color')).toBe(spaceFor('color'));
    expect(spaceFor('classic').symbols).toBe(6);
    expect(spaceFor('color').symbols).toBe(18);
  });
});
