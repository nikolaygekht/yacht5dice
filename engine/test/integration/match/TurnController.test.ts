import { describe, expect, it } from 'vitest';
import type { Roll } from '../../../src/dice/Die';
import { DIE_INDEXES, type DieIndex } from '../../../src/dice/DiceSet';
import type { RollController } from '../../../src/dice/RollController';
import { Match, type TurnPosition } from '../../../src/match/Match';
import { battle, duplicate, freeGame, type ModeRules, type SeatKind } from '../../../src/match/modes';
import { TurnController } from '../../../src/match/TurnController';
import { classicRules, colorRules, type RulesConfig } from '../../../src/rules/config';
import { ScoringController } from '../../../src/scoring/ScoringController';
import { scriptedSource, text } from '../../support/dice';
import { CLASSIC_414, COLOR_734, plain64, type Turn } from '../../support/turns';
import { violation } from '../../support/violation';

const show = (roll: Roll) => roll.map(text).join(' ');

/** `base`'s line-up rule and view of the others, with scripted dice: `dice(seat, round)` is what that turn brings. */
function scripted(base: ModeRules, dice: (seat: number, round: number) => string): ModeRules {
  return {
    allows: base.allows,
    opponentsAtRoundStart: base.opponentsAtRoundStart,
    dice: () => ({ sourceFor: (seat, round) => scriptedSource(dice(seat, round)) }),
  };
}

/** Plays one turn as `plan` says, through the controller. */
function playPlanned(turns: TurnController, plan: Turn) {
  const rolls = turns.begin();
  rolls.roll();
  for (const hold of plan.holds ?? []) {
    for (const i of hold) rolls.dice?.get(i).hold();
    rolls.roll();
  }
  turns.finish(plan.box);
}

/** Plays a whole match, each seat by its own plan, and checks each choice was offered. */
function playPlans(match: Match, plans: readonly (readonly Turn[])[]) {
  const turns = new TurnController(match);
  while (match.current) {
    const { round, seat } = match.current;
    const plan = plans[seat]?.[round - 1];
    if (!plan) throw new Error(`no plan for seat ${seat}, round ${round}`);
    playPlanned(turns, plan);
  }
}

/** The seat on turn's dice, roll by roll, as `show` writes them. */
type Seen = string[];

/**
 * A fixed way to play, from the dice alone: hold the most frequent face (the higher on a tie) and
 * roll while allowed, then take the highest-scoring legal box (the first on a tie).
 */
function playGreedy(match: Match, turns: TurnController, seen: Seen = []) {
  const scoring = new ScoringController(match.rules);
  const rolls = turns.begin();
  rolls.roll();
  seen.push(show(dice(rolls)));
  while (rolls.canRoll) {
    const values = dice(rolls);
    const count = (f: number) => values.filter((d) => d.face === f).length;
    const target = [6, 5, 4, 3, 2, 1].reduce((best, f) => (count(f) > count(best) ? f : best));
    for (const i of DIE_INDEXES) {
      const die = rolls.dice?.get(i);
      if (die?.value.face === target) die.hold();
      else die?.release();
    }
    if (!rolls.canRoll) break;
    rolls.roll();
    seen.push(show(dice(rolls)));
  }
  const options = scoring.options(dice(rolls), match.onTurn.card);
  const best = options.reduce((a, b) => (b.score > a.score ? b : a));
  turns.finish(best.box);
}

function dice(rolls: RollController): Roll {
  if (!rolls.dice) throw new Error('not rolled');
  return rolls.dice.values;
}

function greedyMatch(rules: RulesConfig, mode: ModeRules, lineUp: SeatKind[], seed: number) {
  const match = new Match({ rules, mode, lineUp, seed });
  const turns = new TurnController(match);
  const seen: Seen = [];
  while (!match.isOver) playGreedy(match, turns, seen);
  return { match, seen };
}

describe('M1 — turns go round in order (§2.2)', () => {
  it('a 3-seat Free game: rounds 1…13, seats 0, 1, 2 within each, then over', () => {
    const match = new Match({ rules: classicRules, mode: freeGame, lineUp: ['human', 'bot', 'bot'], seed: 1 });
    const turns = new TurnController(match);
    const seen: TurnPosition[] = [];
    while (turns.canBegin) {
      if (match.current) seen.push(match.current);
      playGreedy(match, turns);
    }
    const expected: TurnPosition[] = [];
    for (let round = 1; round <= 13; round++) {
      for (let seat = 0; seat < 3; seat++) expected.push({ round, seat });
    }
    expect(seen).toEqual(expected);
    expect(match.isOver).toBe(true);
    expect(match.seats.every((s) => s.card.isComplete)).toBe(true);
  });
});

describe('M2 — whole matches in every mode, worked out by hand', () => {
  it('Free game, Classic, 3 seats: 414, 64, 414 — a tie for first, then third', () => {
    const plans = [CLASSIC_414, plain64(classicRules), CLASSIC_414];
    const mode = scripted(freeGame, (seat, round) => plans[seat]?.[round - 1]?.dice ?? '');
    const match = new Match({ rules: classicRules, mode, lineUp: ['human', 'human', 'bot'], seed: 0 });
    playPlans(match, plans);
    expect(match.isOver).toBe(true);
    expect(match.standings).toEqual([
      { seat: 0, grand: 414, place: 1 },
      { seat: 2, grand: 414, place: 1 },
      { seat: 1, grand: 64, place: 3 },
    ]);
  });

  it('Battle, Color: the person 734, the bot 64', () => {
    const plans = [COLOR_734, plain64(colorRules)];
    const mode = scripted(battle, (seat, round) => plans[seat]?.[round - 1]?.dice ?? '');
    const match = new Match({ rules: colorRules, mode, lineUp: ['human', 'bot'], seed: 0 });
    playPlans(match, plans);
    expect(match.isOver).toBe(true);
    expect(match.standings).toEqual([
      { seat: 0, grand: 734, place: 1 },
      { seat: 1, grand: 64, place: 2 },
    ]);
  });

  it('Duplicate, Classic: the same dice each round, played the same way — 414 each, both first', () => {
    // The dice depend on the round only, as in Duplicate.
    const mode = scripted(duplicate, (_seat, round) => CLASSIC_414[round - 1]?.dice ?? '');
    const match = new Match({ rules: classicRules, mode, lineUp: ['human', 'bot'], seed: 0 });
    playPlans(match, [CLASSIC_414, CLASSIC_414]);
    expect(match.seats[0]?.card.totals).toEqual(match.seats[1]?.card.totals);
    expect(match.standings).toEqual([
      { seat: 0, grand: 414, place: 1 },
      { seat: 1, grand: 414, place: 1 },
    ]);
  });
});

describe('M3 — Duplicate: the same scenario for both seats (§7.3)', () => {
  // Turn 1 of seed 42, from sfc32_oracle.py:
  //   S[1][1] = 6g 3r 6b 5g 1r,  S[1][2] = 3g 4b 2b 2b 5b,  S[1][3] = 2g 2g 5r 6r 6r
  function rollsOf(turns: TurnController, holds: readonly (readonly DieIndex[])[]): string[] {
    const rolls = turns.begin();
    rolls.roll();
    const seen = [show(dice(rolls))];
    for (const hold of holds) {
      for (const i of DIE_INDEXES) {
        if (hold.includes(i)) rolls.dice?.get(i).hold();
        else rolls.dice?.get(i).release();
      }
      rolls.roll();
      seen.push(show(dice(rolls)));
    }
    return seen;
  }

  const duplicateMatch = () => new Match({ rules: classicRules, mode: duplicate, lineUp: ['human', 'bot'], seed: 42 });

  it('equal holds give equal dice', () => {
    const turns = new TurnController(duplicateMatch());
    const person = rollsOf(turns, [[0, 2], [0, 2]]);
    turns.finish('sixes');
    const bot = rollsOf(turns, [[0, 2], [0, 2]]);
    expect(person).toEqual(['6g 3r 6b 5g 1r', '6g 4b 6b 2b 5b', '6g 2g 6b 6r 6r']);
    expect(bot).toEqual(person);
  });

  it('diverging holds: each seat gets S[1][k][i] for the dice it rolls', () => {
    const turns = new TurnController(duplicateMatch());
    const person = rollsOf(turns, [[0, 2], [0, 2]]);
    turns.finish('sixes');
    const bot = rollsOf(turns, [[], [2, 3]]);
    expect(person).toEqual(['6g 3r 6b 5g 1r', '6g 4b 6b 2b 5b', '6g 2g 6b 6r 6r']);
    expect(bot).toEqual(['6g 3r 6b 5g 1r', '3g 4b 2b 2b 5b', '2g 2g 2b 2b 6r']);
  });

  it('a whole match, both seats playing the same way: the same cards, both first', () => {
    for (const rules of [classicRules, colorRules]) {
      const { match } = greedyMatch(rules, duplicate, ['human', 'bot'], 20261112);
      const [person, bot] = match.seats;
      for (const box of rules.boxes) expect(bot?.card.score(box)).toBe(person?.card.score(box));
      expect(bot?.card.totals).toEqual(person?.card.totals);
      expect(match.standings.map((s) => s.place)).toEqual([1, 1]);
    }
  });
});

describe('M4 — own dice: one seat’s dice do not depend on another’s play (§7.1, §7.2)', () => {
  /** Plays a 2-seat Free game; seat 0 by `seat0`, seat 1 greedily. Returns what seat 1 rolled. */
  function seat1Saw(seat0: (rolls: RollController) => void): string[] {
    const match = new Match({ rules: classicRules, mode: freeGame, lineUp: ['human', 'bot'], seed: 42 });
    const turns = new TurnController(match);
    const scoring = new ScoringController(classicRules);
    const seen: string[] = [];
    while (!match.isOver) {
      if (match.current?.seat === 0) {
        const rolls = turns.begin();
        seat0(rolls);
        const box = scoring.options(dice(rolls), match.onTurn.card)[0]?.box;
        if (!box) throw new Error('no legal box');
        turns.finish(box);
      } else {
        playGreedy(match, turns, seen);
      }
    }
    return seen;
  }

  it('seat 1 rolls the same dice whether seat 0 rolls once or three times a turn', () => {
    const once = seat1Saw((rolls) => rolls.roll());
    const thrice = seat1Saw((rolls) => {
      rolls.roll();
      rolls.roll();
      rolls.roll();
    });
    expect(thrice).toEqual(once);
    // From sfc32_oracle.py: seat 1's first five dice for match seed 42
    expect(once[0]).toBe('4b 3r 5r 3r 6g');
  });
});

describe('M5 — replay: the same seed and the same decisions give the same match (§8.7)', () => {
  it.each([
    ['Battle, Color', colorRules, battle],
    ['Duplicate, Classic', classicRules, duplicate],
  ] as const)('%s', (_name, rules, mode) => {
    const first = greedyMatch(rules, mode, ['human', 'bot'], 20261112);
    const again = greedyMatch(rules, mode, ['human', 'bot'], 20261112);
    expect(again.seen).toEqual(first.seen);
    expect(again.match.standings).toEqual(first.match.standings);
    const other = greedyMatch(rules, mode, ['human', 'bot'], 20261113);
    expect(other.seen).not.toEqual(first.seen);
  });
});

describe('M8 — out-of-order actions are refused and change nothing', () => {
  const setup = () => {
    const mode = scripted(freeGame, () => '1 2 3 4 6  5 5  5 5');
    const match = new Match({ rules: classicRules, mode, lineUp: ['human', 'bot'], seed: 0 });
    return { match, turns: new TurnController(match) };
  };

  it('between turns: a turn can be begun, not finished', () => {
    const { turns } = setup();
    expect(turns.turn).toBe(null);
    expect(turns.canBegin).toBe(true);
    expect(turns.canFinish).toBe(false);
    expect(violation(() => turns.finish('chance'))).toBe('noTurn');
  });

  it('begin twice: refused, the open turn stays', () => {
    const { match, turns } = setup();
    const rolls = turns.begin();
    rolls.roll();
    expect(turns.canBegin).toBe(false);
    expect(violation(() => turns.begin())).toBe('turnOpen');
    expect(turns.turn).toBe(rolls);
    expect(rolls.rollsUsed).toBe(1);
    expect(match.current).toEqual({ round: 1, seat: 0 });
  });

  it('finish before the first roll: refused, nothing written', () => {
    const { match, turns } = setup();
    const rolls = turns.begin();
    expect(turns.canFinish).toBe(false);
    expect(violation(() => turns.finish('chance'))).toBe('notRolled');
    expect(turns.turn).toBe(rolls);
    expect(match.onTurn.card.filled).toBe(0);
    expect(match.current).toEqual({ round: 1, seat: 0 });
  });

  it('finish into a box the rules refuse: the turn stays open, another box goes through', () => {
    const { match, turns } = setup();
    playPlanned(turns, { dice: '', box: 'chance' }); // seat 0, round 1: Chance 16
    playPlanned(turns, { dice: '', box: 'chance' }); // seat 1
    const rolls = turns.begin(); // seat 0, round 2
    rolls.roll();
    expect(turns.canFinish).toBe(true);
    expect(violation(() => turns.finish('chance'))).toBe('boxFilled');
    expect(turns.turn).toBe(rolls);
    expect(match.current).toEqual({ round: 2, seat: 0 });
    expect(match.onTurn.card.score('chance')).toBe(16);
    expect(match.onTurn.card.filled).toBe(1);
    turns.finish('smallStraight');
    expect(match.seats[0]?.card.score('smallStraight')).toBe(30);
    expect(match.current).toEqual({ round: 2, seat: 1 });
    expect(turns.turn).toBe(null);
  });

  it('after the last turn: nothing begins', () => {
    const { match, turns } = setup();
    const scoring = new ScoringController(classicRules);
    while (!match.isOver) {
      turns.begin().roll();
      const rolls = turns.turn;
      if (!rolls) throw new Error('no turn');
      turns.finish(scoring.options(dice(rolls), match.onTurn.card)[0]?.box ?? 'chance');
    }
    expect(turns.canBegin).toBe(false);
    expect(violation(() => turns.begin())).toBe('matchOver');
    expect(turns.turn).toBe(null);
  });
});

describe('the result of a turn (step 019, CODEX-REVIEW A)', () => {
  const twoSeats = (dice: string) => new Match({ rules: classicRules, mode: scripted(freeGame, () => dice), lineUp: ['human', 'human'], seed: 1 });

  it('finish returns the round, the seat, the box and its score — a legal zero is 0', () => {
    const match = twoSeats('3 3 3 5 5');
    const turns = new TurnController(match);
    turns.begin().roll();
    expect(turns.finish('largeStraight')).toEqual({ round: 1, seat: 0, box: 'largeStraight', score: 0 });
    turns.begin().roll();
    expect(turns.finish('fullHouse')).toEqual({ round: 1, seat: 1, box: 'fullHouse', score: 25 });
    turns.begin().roll();
    expect(turns.finish('threes')).toEqual({ round: 2, seat: 0, box: 'threes', score: 9 });
  });

  it('a Yacht bonus is the card’s, not the box’s score', () => {
    const match = new Match({ rules: classicRules, mode: scripted(freeGame, () => '6 6 6 6 6'), lineUp: ['human'], seed: 1 });
    const turns = new TurnController(match);
    turns.begin().roll();
    turns.finish('yacht');
    turns.begin().roll();
    expect(turns.finish('sixes')).toEqual({ round: 2, seat: 0, box: 'sixes', score: 30 });
    expect(match.seats[0]?.card.totals.yachtBonus).toBe(100);
  });
});
