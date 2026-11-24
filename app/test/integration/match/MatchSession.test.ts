import { describe, expect, it } from 'vitest';
import { RuleViolation, type BoxId } from '@yacht/engine';
import { MatchSession } from '../../../src/match/MatchSession';
import type { MatchView } from '../../../src/match/matchView';
import { dice, scriptedMode, type Script } from '../../support/scripted';

const written = (view: MatchView, box: BoxId): number | null => {
  const state = view.sections.flatMap((s) => s.boxes).find((b) => b.box === box)?.state;
  return state?.kind === 'written' ? state.score : null;
};

// A Classic match by hand (GAME-DESIGN §3–6). Turn 2 holds two aces and rolls again.
const classic: Script = [
  [dice('66666')], //                       Yacht 50
  [dice('11456'), dice('11123')], //        hold 1 1, roll → 11123: Aces 3
  [dice('22245')], //                       Twos 6
  [dice('33312')], //                       Threes 9
  [dice('44412')], //                       Fours 12
  [dice('55512')], //                       Fives 15
  [dice('66612')], //                       Sixes 18 → upper 63, bonus 35
  [dice('33355')], //                       Full House 25
  [dice('12345')], //                       Large Straight 40
  [dice('12346')], //                       Small Straight 30
  [dice('44461')], //                       Three of a Kind 19
  [dice('55556')], //                       Four of a Kind 26
  [dice('66666')], //                       Joker: Chance 30, Yacht bonus +100 (§4.3–4.4)
];
const classicOrder: BoxId[] = ['yacht', 'aces', 'twos', 'threes', 'fours', 'fives', 'sixes', 'fullHouse', 'largeStraight', 'smallStraight', 'threeOfAKind', 'fourOfAKind', 'chance'];

describe('MatchSession', () => {
  it('plays a whole Classic match: rolls, holds, writes, and ends with the total by hand', () => {
    const session = new MatchSession({ rules: 'classic', seed: 1, seeds: () => 2, mode: scriptedMode(classic) });

    classicOrder.forEach((box, i) => {
      expect(session.view).toMatchObject({ round: i + 1, rollsUsed: 0, dice: null, isOver: false });
      session.run({ kind: 'roll' });
      if (i === 1) {
        session.run({ kind: 'hold', die: 0 });
        session.run({ kind: 'hold', die: 1 });
        session.run({ kind: 'roll' });
        expect(session.view.dice?.map((d) => d.face)).toEqual([1, 1, 1, 2, 3]);
      }
      session.run({ kind: 'write', box });
      expect(written(session.view, box)).not.toBeNull();
    });

    const end = session.view;
    expect(end.isOver).toBe(true);
    // Upper 63 + 35; lower 50 + 25 + 40 + 30 + 19 + 26 + 30 = 220, Yacht bonus 100.
    expect(end.totals).toMatchObject({ upper: 63, upperBonus: 35, lower: 220, yachtBonus: 100, grand: 418 });
  });

  it('plays a whole Color match of 17 turns', () => {
    const script: Script = Array.from({ length: 17 }, () => [dice('12345', 'bbbbb')]);
    const session = new MatchSession({ rules: 'color', seed: 1, seeds: () => 2, mode: scriptedMode(script) });

    for (let round = 1; round <= 17; round += 1) {
      session.run({ kind: 'roll' });
      const first = session.view.sections.flatMap((s) => s.boxes).find((b) => b.state.kind === 'open');
      if (!first) throw new Error('no open box');
      session.run({ kind: 'write', box: first.box });
    }

    // In card order with 12345 all blue: Aces..Fives 1+2+3+4+5, Sixes 0; Small Straight 30,
    // Large Straight 40, Chance 15, Blue Flush 35; the rest 0 (§3–5).
    expect(session.view).toMatchObject({ isOver: true, rounds: 17 });
    expect(session.view.totals).toMatchObject({ upper: 15, lower: 120, grand: 135 });
  });

  it('a release frees a held die for the next roll', () => {
    const session = new MatchSession({ rules: 'classic', seed: 1, seeds: () => 2, mode: scriptedMode([[dice('11111'), dice('22222')]]) });
    session.run({ kind: 'roll' });
    session.run({ kind: 'hold', die: 0 });
    session.run({ kind: 'release', die: 0 });
    session.run({ kind: 'roll' });
    expect(session.view.dice?.map((d) => d.face)).toEqual([2, 2, 2, 2, 2]);
  });

  it('plays again: the same rules, a fresh seed from the source, an empty card', () => {
    const seeds = [7, 8];
    const session = new MatchSession({ rules: 'color', seed: 1, seeds: () => seeds.shift() ?? 0 });
    session.run({ kind: 'roll' });
    session.run({ kind: 'write', box: 'chance' });
    session.run({ kind: 'again' });

    expect(session.seed).toBe(7);
    expect(session.view).toMatchObject({ rules: 'color', round: 1, rounds: 17, dice: null, isOver: false });
    expect(session.view.totals.grand).toBe(0);
  });

  it('the same seed plays the same dice', () => {
    const a = new MatchSession({ rules: 'classic', seed: 12345, seeds: () => 0 });
    const b = new MatchSession({ rules: 'classic', seed: 12345, seeds: () => 0 });
    a.run({ kind: 'roll' });
    b.run({ kind: 'roll' });
    expect(a.view.dice).toEqual(b.view.dice);
  });

  it('leaves the rules to the engine: a command the selection would never send is refused', () => {
    const session = new MatchSession({ rules: 'classic', seed: 1, seeds: () => 2 });
    expect(() => session.run({ kind: 'write', box: 'chance' })).toThrow(RuleViolation);
  });
});
