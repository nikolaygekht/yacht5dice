import { describe, expect, it } from 'vitest';
import { Match, TurnController, classicRules, colorRules, type BoxId, type RulesConfig } from '@yacht/engine';
import { matchView, type BoxView, type MatchView } from '../../../src/match/matchView';
import { dice, scriptedBattle, scriptedMode, scriptedSeats, type Script } from '../../support/scripted';
import { faceToFace, solo, versus } from '../../support/views';

function start(rules: RulesConfig, script: Script) {
  const match = new Match({ rules, mode: scriptedMode(script), lineUp: ['human'], seed: 1 });
  return { match, turns: new TurnController(match) };
}

function box(view: MatchView, id: BoxId): BoxView {
  const found = view.sections.flatMap((s) => s.boxes).find((b) => b.box === id);
  if (!found) throw new Error(`no box ${id} in the view`);
  return found;
}

/** Every turn of a Classic match rolls 33355 once. */
const classicScript: Script = Array.from({ length: 13 }, () => [dice('33355')]);

describe('matchView — before the first roll', () => {
  it('shows turn 1 of 13, no dice, every box closed, and lets the player roll', () => {
    const { match, turns } = start(classicRules, classicScript);
    const view = matchView(match, turns.turn, solo('classic'));

    expect(view).toMatchObject({ rules: 'classic', round: 1, rounds: 13, rollsUsed: 0, dice: null, canRoll: true, isOver: false });
    expect(view.sections.map((s) => s.section)).toEqual(['upper', 'lower']);
    expect(view.sections.flatMap((s) => s.boxes).every((b) => b.state.kind === 'closed')).toBe(true);
    expect(view.best).toEqual([]);
    expect(view.upperThreshold).toBe(63);
  });
});

describe('matchView — a roll on the table (P-3)', () => {
  it('shows what 33355 scores in every Classic box (GAME-DESIGN §3–4, §6.2)', () => {
    const { match, turns } = start(classicRules, classicScript);
    turns.begin().roll();
    const view = matchView(match, turns.turn, solo('classic'));

    const scores = view.sections.flatMap((s) => s.boxes).map((b) => [b.box, b.state.kind === 'open' ? b.state.score : null]);
    expect(scores).toEqual([
      ['aces', 0], ['twos', 0], ['threes', 9], ['fours', 0], ['fives', 10], ['sixes', 0],
      ['threeOfAKind', 19], ['fourOfAKind', 0], ['fullHouse', 25], ['smallStraight', 0],
      ['largeStraight', 0], ['yacht', 0], ['chance', 19],
    ]);
    expect(view).toMatchObject({ rollsUsed: 1, canRoll: true });
  });

  it('names the three best options, ties in scorecard order, and never a zero', () => {
    const { match, turns } = start(classicRules, classicScript);
    turns.begin().roll();

    expect(matchView(match, turns.turn, solo('classic')).best).toEqual([
      { box: 'fullHouse', score: 25 },
      { box: 'threeOfAKind', score: 19 },
      { box: 'chance', score: 19 },
    ]);
  });

  it('gives fewer than three when fewer score above zero', () => {
    // 12346 in Classic: Aces 1, Twos 2, Threes 3, Fours 4, Sixes 6, Small Straight 30, Chance 16.
    const { match, turns } = start(classicRules, [[dice('12346')]]);
    turns.begin().roll();
    expect(matchView(match, turns.turn, solo('classic')).best).toEqual([
      { box: 'smallStraight', score: 30 },
      { box: 'chance', score: 16 },
      { box: 'sixes', score: 6 },
    ]);
  });

  it('never a zero, though fewer than three then remain (step 029)', () => {
    // nine boxes written first; open: Threes, Three of a Kind, Chance, Yacht — 33355 scores 9, 19, 19, 0
    const open: BoxId[] = ['threes', 'threeOfAKind', 'chance', 'yacht'];
    const { match, turns } = start(classicRules, classicScript);
    for (const b of classicRules.boxes.filter((x) => !open.includes(x))) {
      turns.begin().roll();
      turns.finish(b);
    }
    turns.begin().roll();
    expect(matchView(match, turns.turn, solo('classic')).best).toEqual([
      { box: 'threeOfAKind', score: 19 },
      { box: 'chance', score: 19 },
      { box: 'threes', score: 9 },
    ]);
    turns.finish('threeOfAKind');
    turns.begin().roll();
    turns.finish('chance');
    turns.begin().roll();
    expect(matchView(match, turns.turn, solo('classic')).best).toEqual([{ box: 'threes', score: 9 }]); // Yacht's 0 left out
  });

  it('shows the grand total each box would leave, the upper bonus included (§6.1)', () => {
    // Twos 6, Threes 9, Fours 12, Fives 15, Sixes 18 make 60; Aces 3 from 11123 reaches 63 → +35.
    const { match, turns } = start(classicRules, [[dice('11123')]]);
    const card = match.seats[0]?.card;
    for (const [b, s] of [['twos', 6], ['threes', 9], ['fours', 12], ['fives', 15], ['sixes', 18]] as const) card?.write(b, s);
    turns.begin().roll();
    const view = matchView(match, turns.turn, solo('classic'));

    expect(box(view, 'aces').state).toEqual({ kind: 'open', score: 3, totalAfter: 98 });
    expect(box(view, 'chance').state).toEqual({ kind: 'open', score: 8, totalAfter: 68 });
    expect(box(view, 'sixes').state).toEqual({ kind: 'written', score: 18 });
    expect(view.totals).toMatchObject({ upper: 60, upperBonus: 0, grand: 60 });
  });

  it('under the free Joker, opens every empty box at full value (§4.4, D-053)', () => {
    // Yacht already 50, five fours: any empty box, an upper one five of its face; +100 in each total.
    const { match, turns } = start(classicRules, [[dice('44444')]]);
    match.seats[0]?.card.write('yacht', 50);
    turns.begin().roll();
    const view = matchView(match, turns.turn, solo('classic'));

    const open = view.sections.flatMap((s) => s.boxes).filter((b) => b.state.kind === 'open');
    expect(open.map((b) => b.box)).toEqual(classicRules.boxes.filter((b) => b !== 'yacht'));
    expect(box(view, 'fours').state).toEqual({ kind: 'open', score: 20, totalAfter: 170 });
    expect(box(view, 'sixes').state).toEqual({ kind: 'open', score: 30, totalAfter: 180 });
    expect(box(view, 'largeStraight').state).toEqual({ kind: 'open', score: 40, totalAfter: 190 });
    expect(box(view, 'chance').state).toEqual({ kind: 'open', score: 20, totalAfter: 170 });
  });
});

describe('matchView — the dice', () => {
  it('shows each die with its face, colour and hold; after the third roll none can be held', () => {
    const { match, turns } = start(colorRules, [[dice('12345', 'rgbrg'), dice('66666', 'bbbbb'), dice('22222', 'ggggg')]]);
    const roll = turns.begin();
    roll.roll();
    roll.dice?.get(0).hold();

    const first = matchView(match, turns.turn, solo('color'));
    expect(first.dice).toEqual([
      { face: 1, color: 0, held: true, canHold: true },
      { face: 2, color: 1, held: false, canHold: true },
      { face: 3, color: 2, held: false, canHold: true },
      { face: 4, color: 0, held: false, canHold: true },
      { face: 5, color: 1, held: false, canHold: true },
    ]);

    roll.roll();
    roll.roll();
    const last = matchView(match, turns.turn, solo('color'));
    expect(last.dice?.map((d) => [d.face, d.held, d.canHold])).toEqual([
      [1, true, false], [2, false, false], [2, false, false], [2, false, false], [2, false, false],
    ]);
    expect(last).toMatchObject({ rollsUsed: 3, canRoll: false });
  });

  it('cannot roll with all five held', () => {
    const { match, turns } = start(classicRules, classicScript);
    const roll = turns.begin();
    roll.roll();
    for (const i of [0, 1, 2, 3, 4] as const) roll.dice?.get(i).hold();
    expect(matchView(match, turns.turn, solo('classic')).canRoll).toBe(false);
  });
});

describe('matchView — Color', () => {
  it('has the color section and scores an all-red 12345 (§5, §6.2)', () => {
    const { match, turns } = start(colorRules, [[dice('12345', 'rrrrr')]]);
    turns.begin().roll();
    const view = matchView(match, turns.turn, solo('color'));

    expect(view.rounds).toBe(17);
    expect(view.sections.map((s) => [s.section, s.boxes.map((b) => b.box)])).toContainEqual([
      'color', ['redFlush', 'greenFlush', 'blueFlush', 'colorFullHouse'],
    ]);
    expect(view.best).toEqual([
      { box: 'largeStraight', score: 40 },
      { box: 'redFlush', score: 35 },
      { box: 'smallStraight', score: 30 },
    ]);
    expect(box(view, 'colorFullHouse').state).toMatchObject({ kind: 'open', score: 0 });
  });
});

describe('matchView — the end', () => {
  it('after the last box: over, every box written, the last round shown, nothing to roll', () => {
    const { match, turns } = start(classicRules, classicScript);
    for (let round = 1; round <= 13; round += 1) {
      turns.begin().roll();
      const open = matchView(match, turns.turn, solo('classic')).sections.flatMap((s) => s.boxes).find((b) => b.state.kind === 'open');
      if (!open) throw new Error('no open box');
      turns.finish(open.box);
    }
    const view = matchView(match, turns.turn, solo('classic'));

    expect(view).toMatchObject({ isOver: true, round: 13, rounds: 13, dice: null, canRoll: false, best: [] });
    expect(view.sections.flatMap((s) => s.boxes).every((b) => b.state.kind === 'written')).toBe(true);
    // In order: Aces 0, Twos 0, Threes 9, Fours 0, Fives 10, Sixes 0; 3K 19, 4K 0, FH 25, SS 0, LS 0, Yacht 0, Chance 19.
    expect(view.totals).toMatchObject({ upper: 19, upperBonus: 0, lower: 63, grand: 82 });
  });
});

describe('matchView — a solo game', () => {
  it('is the Free game with one seat, the person, on turn', () => {
    const { match, turns } = start(classicRules, classicScript);
    const view = matchView(match, turns.turn, solo('classic'));

    expect(view).toMatchObject({ mode: 'freeGame', bot: null, debug: false });
    expect(view.seats).toEqual([{ who: { kind: 'person' }, totals: match.seats[0]?.card.totals, onTurn: true, last: null }]);
  });
});

describe('matchView — a Battle (§7.2)', () => {
  /** Classic: the person rolls 33355 every turn; the bot 66612. */
  function battle() {
    const match = new Match({
      rules: classicRules,
      mode: scriptedBattle(Array.from({ length: 13 }, () => [dice('33355')]), Array.from({ length: 13 }, () => [dice('66612')])),
      lineUp: ['human', 'bot'],
      seed: 1,
    });
    return { match, turns: new TurnController(match) };
  }

  it('starts with the person on turn, both seats, every box empty in both columns', () => {
    const { match, turns } = battle();
    const view = matchView(match, turns.turn, versus('classic', 'margo'));

    expect(view.mode).toBe('battle');
    expect(view.seats.map((s) => [s.who, s.onTurn])).toEqual([
      [{ kind: 'person' }, true],
      [{ kind: 'bot', id: 'margo' }, false],
    ]);
    expect(view.sections.flatMap((s) => s.boxes).every((b) => b.bySeat.every((score) => score === null))).toBe(true);
    expect(view.canRoll).toBe(true);
  });

  it('shows each seat’s written boxes in its column and its own totals', () => {
    const { match, turns } = battle();
    turns.begin().roll();
    turns.finish('fullHouse'); // the person: 25
    turns.begin().roll();
    turns.finish('threeOfAKind'); // the bot: 6+6+6+1+2 = 21 (§4.2)
    const view = matchView(match, turns.turn, versus('classic', 'margo'));

    expect(box(view, 'fullHouse')).toMatchObject({ state: { kind: 'written', score: 25 }, bySeat: [25, null] });
    expect(box(view, 'threeOfAKind')).toMatchObject({ state: { kind: 'closed' }, bySeat: [null, 21] });
    expect(view.seats.map((s) => s.totals.grand)).toEqual([25, 21]);
    expect(view.totals.grand).toBe(25); // the person's
  });

  it('on the bot’s turn the person can do nothing: no dice of theirs, nothing open, nothing to roll', () => {
    const { match, turns } = battle();
    turns.begin().roll();
    turns.finish('fullHouse');
    turns.begin().roll(); // the bot's first roll
    const view = matchView(match, turns.turn, versus('classic', 'margo'));

    expect(view).toMatchObject({ dice: null, rollsUsed: 0, canRoll: false, best: [] });
    expect(view.sections.flatMap((s) => s.boxes).some((b) => b.state.kind === 'open')).toBe(false);
    expect(view.seats.map((s) => s.onTurn)).toEqual([false, true]);
  });

  it('while a bot’s turn is shown, that turn is the one on screen — even after its write passed the turn on', () => {
    const { match, turns } = battle();
    turns.begin().roll();
    turns.finish('fullHouse');
    turns.begin().roll();
    turns.finish('sixes'); // the bot wrote; the match is back to the person
    const bot = { round: 1, seat: 1, rollsUsed: 1 as const, dice: dice('66612'), kept: 0, decision: null, options: [{ box: 'sixes' as const, score: 18 }] };
    const view = matchView(match, turns.turn, versus('classic', 'margo', true), { bot, last: [null, null] });

    expect(view.bot).toMatchObject({ seat: 1, opponent: 'margo', rollsUsed: 1, move: null });
    expect(view.seats.map((s) => s.onTurn)).toEqual([false, true]);
    expect(view).toMatchObject({ canRoll: false, dice: null, debug: true });
    // its round too: the match is in round 2 already (CODEX-REVIEW #8)
    expect(match.current?.round).toBe(2);
    expect(view.round).toBe(1);
  });

  it('carries each seat’s last write, as the session shows it', () => {
    const { match, turns } = battle();
    const view = matchView(match, turns.turn, versus('classic', 'margo'), { bot: null, last: [null, { box: 'sixes', score: 18 }] });
    expect(view.seats.map((s) => s.last)).toEqual([null, { box: 'sixes', score: 18 }]);
  });
});

describe('matchView — face to face: "me" is the person to play (D-042)', () => {
  /** Two people: the first rolls 33355, the second 12346, every turn. */
  function twoPeople() {
    const each = (faces: string): Script => Array.from({ length: 13 }, () => [dice(faces)]);
    const match = new Match({ rules: classicRules, mode: scriptedSeats(each('33355'), each('12346')), lineUp: ['human', 'human'], seed: 1 });
    return { match, turns: new TurnController(match) };
  }

  it('the first person’s turn: their dice, their open boxes, their totals', () => {
    const { match, turns } = twoPeople();
    turns.begin().roll();
    const view = matchView(match, turns.turn, faceToFace('classic'));
    expect(view.me).toBe(0);
    expect(view.dice?.map((d) => d.face)).toEqual([3, 3, 3, 5, 5]);
    expect(view.canRoll).toBe(true);
    expect(view.seats.map((s) => s.onTurn)).toEqual([true, false]);
  });

  it('after the first writes, the second is "me": their roll, their "+N", the first’s write in its column', () => {
    const { match, turns } = twoPeople();
    turns.begin().roll();
    turns.finish('fullHouse');
    turns.begin().roll();
    const view = matchView(match, turns.turn, faceToFace('classic'));
    expect(view.me).toBe(1);
    expect(view.dice?.map((d) => d.face)).toEqual([1, 2, 3, 4, 6]);
    const box = (id: BoxId) => view.sections.flatMap((s) => s.boxes).find((b) => b.box === id) as BoxView;
    // 12346: a Small Straight, 30 (§4.1) — open for the second; the first's Full House written, 25.
    expect(box('smallStraight').state).toMatchObject({ kind: 'open', score: 30 });
    expect(box('fullHouse').state).toMatchObject({ kind: 'open', score: 0 });
    expect(box('fullHouse').bySeat).toEqual([25, null]);
    expect(view.totals.grand).toBe(0);
    expect(view.seats.map((s) => s.onTurn)).toEqual([false, true]);
  });

  it('before the second’s first roll: no dice, and they can roll', () => {
    const { match, turns } = twoPeople();
    turns.begin().roll();
    turns.finish('chance');
    const view = matchView(match, turns.turn, faceToFace('classic'));
    expect(view).toMatchObject({ me: 1, dice: null, canRoll: true, rollsUsed: 0 });
  });

  it('a Battle keeps the person as "me" on the bot’s turn', () => {
    const script: Script = Array.from({ length: 13 }, () => [dice('33355')]);
    const match = new Match({ rules: classicRules, mode: scriptedBattle(script, script), lineUp: ['human', 'bot'], seed: 1 });
    const turns = new TurnController(match);
    turns.begin().roll();
    turns.finish('chance');
    const view = matchView(match, turns.turn, versus('classic', 'margo'));
    expect(view).toMatchObject({ me: 0, canRoll: false, dice: null });
  });
});

describe('matchView — the outcome, from the standings (GAME-DESIGN §2.2; CODEX-REVIEW C)', () => {
  /** Two people: the first rolls 33355, the second 12346; each writes the box given, round 1. */
  function afterRoundOne(first: BoxId, second: BoxId): MatchView {
    const each = (faces: string): Script => Array.from({ length: 13 }, () => [dice(faces)]);
    const match = new Match({ rules: classicRules, mode: scriptedSeats(each('33355'), each('12346')), lineUp: ['human', 'human'], seed: 1 });
    const turns = new TurnController(match);
    turns.begin().roll();
    turns.finish(first);
    turns.begin().roll();
    turns.finish(second);
    return matchView(match, turns.turn, faceToFace('classic'));
  }

  it('the first seat ahead: its seat and by how much — Full House 25 against Chance 16', () => {
    expect(afterRoundOne('fullHouse', 'chance').outcome).toEqual({ kind: 'win', seat: 0, margin: 9 });
  });

  it('the second seat ahead — Aces 0 against Chance 16', () => {
    expect(afterRoundOne('aces', 'chance').outcome).toEqual({ kind: 'win', seat: 1, margin: 16 });
  });

  it('equal totals: a draw — a Large Straight 0 against a Yacht 0', () => {
    expect(afterRoundOne('largeStraight', 'yacht').outcome).toEqual({ kind: 'draw' });
  });

  it('one person alone: solo', () => {
    const { match, turns } = start(classicRules, classicScript);
    expect(matchView(match, turns.turn, solo('classic')).outcome).toEqual({ kind: 'solo' });
  });
});
