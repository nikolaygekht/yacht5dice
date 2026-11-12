import { describe, expect, it } from 'vitest';
import type { DiceSource } from '../../../src/dice/DiceSource';
import { Match, type TurnPosition } from '../../../src/match/Match';
import { battle, duplicate, freeGame, type ModeRules, type SeatKind } from '../../../src/match/modes';
import { classicRules, colorRules } from '../../../src/rules/config';
import { violation } from '../../support/violation';

/** A mode that allows any line-up and hands out marked dice sources, recording how it was built. */
function stubMode() {
  const built: { seed: number; seats: number; rounds: number }[] = [];
  const mode: ModeRules = {
    allows: () => true,
    dice: (seed, seats, rounds) => {
      built.push({ seed, seats, rounds });
      return { sourceFor: (seat, round) => ({ seat, round, dieFor: () => ({ face: 1, color: 0 }) }) as DiceSource };
    },
  };
  return { mode, built };
}

const lineUp = (n: number): SeatKind[] => Array.from({ length: n }, () => 'human');

function match(seats: number, rules = classicRules) {
  return new Match({ rules, mode: stubMode().mode, lineUp: lineUp(seats), seed: 7 });
}

/** The seat on turn writes its box — the first empty one; the match is not asked to. */
function writeBox(m: Match) {
  const at = m.current;
  if (!at) throw new Error('the match is over');
  const card = m.seats[at.seat]?.card;
  const box = m.rules.boxes.find((b) => card?.score(b) === null);
  if (!card || !box) throw new Error('no empty box');
  card.write(box, 1);
}

describe('Match — seats', () => {
  it('one seat per line-up entry, in order, each with its own empty card of the rules', () => {
    const m = new Match({ rules: colorRules, mode: freeGame, lineUp: ['bot', 'human', 'bot'], seed: 1 });
    expect(m.seats.map((s) => s.kind)).toEqual(['bot', 'human', 'bot']);
    expect(new Set(m.seats.map((s) => s.card)).size).toBe(3);
    for (const seat of m.seats) {
      expect(seat.card.rules).toBe(colorRules);
      expect(seat.card.filled).toBe(0);
    }
  });

  it('M7 — a line-up the mode does not allow is refused (§7)', () => {
    const at = (mode: ModeRules, kinds: SeatKind[]) =>
      violation(() => new Match({ rules: classicRules, mode, lineUp: kinds, seed: 1 }));
    expect(at(freeGame, [])).toBe('lineUp');
    expect(at(freeGame, lineUp(5))).toBe('lineUp');
    expect(at(battle, ['bot', 'human'])).toBe('lineUp');
    expect(at(duplicate, ['human', 'human'])).toBe('lineUp');
    expect(at(duplicate, ['human', 'bot'])).toBe('none');
  });

  it('builds its dice from the seed, the number of seats and the rounds of the rules', () => {
    const { mode, built } = stubMode();
    new Match({ rules: colorRules, mode, lineUp: lineUp(3), seed: 42 });
    expect(built).toEqual([{ seed: 42, seats: 3, rounds: 17 }]);
  });
});

describe('Match — whose turn (§2.2)', () => {
  it('M1 — rounds 1…N, seats in line-up order within a round, then over', () => {
    const m = match(3);
    const seen: TurnPosition[] = [];
    while (m.current) {
      seen.push(m.current);
      writeBox(m);
      m.advance();
    }
    const expected: TurnPosition[] = [];
    for (let round = 1; round <= 13; round++) {
      for (let seat = 0; seat < 3; seat++) expected.push({ round, seat });
    }
    expect(seen).toEqual(expected);
    expect(m.isOver).toBe(true);
    expect(m.seats.every((s) => s.card.isComplete)).toBe(true);
  });

  it('a solo match: one seat, 13 rounds', () => {
    const m = match(1);
    let turns = 0;
    while (!m.isOver) {
      expect(m.current).toEqual({ round: turns + 1, seat: 0 });
      writeBox(m);
      m.advance();
      turns++;
    }
    expect(turns).toBe(13);
  });

  it('the seat on turn is the seat of the turn that is due', () => {
    const m = new Match({ rules: classicRules, mode: freeGame, lineUp: ['human', 'bot'], seed: 1 });
    expect(m.onTurn).toBe(m.seats[0]);
    writeBox(m);
    m.advance();
    expect(m.onTurn).toBe(m.seats[1]);
  });

  it('the dice are the supply’s for the turn that is due', () => {
    const m = match(2);
    expect(m.dice).toMatchObject({ seat: 0, round: 1 });
    writeBox(m);
    m.advance();
    expect(m.dice).toMatchObject({ seat: 1, round: 1 });
    writeBox(m);
    m.advance();
    expect(m.dice).toMatchObject({ seat: 0, round: 2 });
  });
});

describe('Match — refusals change nothing', () => {
  it('the turn does not pass before the seat on turn has written its box', () => {
    const m = match(2);
    expect(violation(() => m.advance())).toBe('boxNotWritten');
    expect(m.current).toEqual({ round: 1, seat: 0 });
  });

  it('nor when the seat on turn has written two boxes this round', () => {
    const m = match(2);
    writeBox(m);
    writeBox(m);
    expect(violation(() => m.advance())).toBe('boxNotWritten');
    expect(m.current).toEqual({ round: 1, seat: 0 });
  });

  it('nor when another seat wrote instead', () => {
    const m = match(2);
    m.seats[1]?.card.write('chance', 20);
    expect(violation(() => m.advance())).toBe('boxNotWritten');
  });

  it('once the match is over: no turn, no dice, no advancing', () => {
    const m = match(1);
    while (!m.isOver) {
      writeBox(m);
      m.advance();
    }
    expect(m.current).toBe(null);
    expect(violation(() => m.advance())).toBe('matchOver');
    expect(violation(() => m.dice)).toBe('matchOver');
    expect(violation(() => m.onTurn)).toBe('matchOver');
  });
});

describe('Match — standings', () => {
  it('are the standings of its cards, as they stand', () => {
    const m = match(3);
    m.seats[0]?.card.write('chance', 10);
    m.seats[1]?.card.write('chance', 30);
    m.seats[2]?.card.write('chance', 10);
    expect(m.standings).toEqual([
      { seat: 1, grand: 30, place: 1 },
      { seat: 0, grand: 10, place: 2 },
      { seat: 2, grand: 10, place: 2 },
    ]);
  });
});
