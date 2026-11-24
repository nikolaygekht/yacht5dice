import { describe, expect, it } from 'vitest';
import { Match, TurnController, classicRules, type BoxId, type DieIndex } from '@yacht/engine';
import { matchView, type MatchView } from '../../../src/match/matchView';
import { START, chosenBox, next, type Input, type Selection } from '../../../src/match/selection';
import { dice, scriptedMode } from '../../support/scripted';

const key = (k: 'Space' | 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Enter' | 'Escape'): Input => ({ kind: 'key', key: k });
const sel = (s: Partial<Selection>): Selection => ({ ...START, ...s });

/** A Classic match whose first turn rolls 33355 three times over. */
function game() {
  const match = new Match({ rules: classicRules, mode: scriptedMode([[dice('33355'), dice('33355'), dice('33355')]]), lineUp: ['human'], seed: 1 });
  const turns = new TurnController(match);
  return {
    match,
    turns,
    view: (): MatchView => matchView(match, turns.turn, 'classic'),
  };
}

function rolled(times = 1): MatchView {
  const g = game();
  const roll = g.turns.begin();
  for (let i = 0; i < times; i += 1) roll.roll();
  return g.view();
}

const holding = (die: DieIndex): MatchView => {
  const g = game();
  const roll = g.turns.begin();
  roll.roll();
  roll.dice?.get(die).hold();
  return g.view();
};

describe('selection — rolling (D-026)', () => {
  it('Enter rolls from the dice', () => {
    expect(next(START, game().view(), key('Enter'))).toEqual({ selection: START, command: { kind: 'roll' } });
    expect(next(sel({ die: 3 }), rolled(), key('Enter'))).toEqual({ selection: sel({ die: 3 }), command: { kind: 'roll' } });
  });

  it('Enter with no roll left does nothing — it never steps into the card by itself', () => {
    expect(next(START, rolled(3), key('Enter'))).toEqual({ selection: START, command: null });
  });

  it('the Roll button rolls from anywhere and drops a chosen box', () => {
    expect(next(sel({ focus: 'card', box: 'fullHouse' }), rolled(), { kind: 'roll' })).toEqual({
      selection: START,
      command: { kind: 'roll' },
    });
  });
});

describe('selection — the dice (D-026)', () => {
  it('← and → move between the five dice and stop at the ends', () => {
    const view = rolled();
    expect(next(START, view, key('ArrowRight')).selection.die).toBe(1);
    expect(next(sel({ die: 4 }), view, key('ArrowRight')).selection.die).toBe(4);
    expect(next(sel({ die: 3 }), view, key('ArrowLeft')).selection.die).toBe(2);
    expect(next(START, view, key('ArrowLeft')).selection.die).toBe(0);
  });

  it('Space holds a free die and releases a held one — a switch', () => {
    expect(next(sel({ die: 2 }), rolled(), key('Space')).command).toEqual({ kind: 'hold', die: 2 });
    expect(next(sel({ die: 2 }), holding(2), key('Space')).command).toEqual({ kind: 'release', die: 2 });
  });

  it('Space does nothing in the card', () => {
    expect(next(sel({ focus: 'card', box: 'aces' }), rolled(), key('Space')).command).toBeNull();
  });

  it('a tap holds a free die, releases a held one, and selects it', () => {
    expect(next(START, rolled(), { kind: 'tapDie', die: 3 })).toEqual({
      selection: sel({ die: 3 }),
      command: { kind: 'hold', die: 3 },
    });
    expect(next(START, holding(3), { kind: 'tapDie', die: 3 }).command).toEqual({ kind: 'release', die: 3 });
  });
});

describe('selection — the card (D-026, P-3)', () => {
  it('↓ goes down to the card with the first box that can be written chosen', () => {
    expect(next(sel({ die: 2 }), rolled(), key('ArrowDown'))).toEqual({ selection: sel({ die: 2, focus: 'card', box: 'aces' }), command: null });
  });

  it('↓ and ↑ move between writable boxes in card order; ↓ stops at the last', () => {
    const view = rolled();
    expect(next(sel({ focus: 'card', box: 'aces' }), view, key('ArrowDown')).selection.box).toBe('twos');
    expect(next(sel({ focus: 'card', box: 'chance' }), view, key('ArrowDown')).selection.box).toBe('chance');
    expect(next(sel({ focus: 'card', box: 'twos' }), view, key('ArrowUp')).selection.box).toBe('aces');
  });

  it('↑ from the first writable box climbs back to the dice and drops the box', () => {
    expect(next(sel({ focus: 'card', box: 'aces', die: 3 }), rolled(), key('ArrowUp'))).toEqual({ selection: sel({ die: 3 }), command: null });
    expect(next(sel({ focus: 'card' }), rolled(), key('ArrowUp')).selection).toEqual(START);
  });

  it('↓ in the card with no box chosen yet chooses the first', () => {
    expect(next(sel({ focus: 'card' }), rolled(), key('ArrowDown')).selection.box).toBe('aces');
  });

  it('Enter in the card writes the chosen box and starts afresh on the dice', () => {
    expect(next(sel({ focus: 'card', box: 'fullHouse', die: 3 }), rolled(), key('Enter'))).toEqual({
      selection: START,
      command: { kind: 'write', box: 'fullHouse' },
    });
  });

  it('Esc goes back to the dice and drops the chosen box', () => {
    expect(next(sel({ focus: 'card', box: 'fullHouse', die: 2 }), rolled(), key('Escape'))).toEqual({
      selection: sel({ die: 2 }),
      command: null,
    });
  });

  it('a tap chooses a writable box; the confirm writes it', () => {
    const view = rolled();
    const chosen = next(START, view, { kind: 'tapBox', box: 'fullHouse' });
    expect(chosen).toEqual({ selection: sel({ focus: 'card', box: 'fullHouse' }), command: null });
    expect(next(chosen.selection, view, { kind: 'confirm' }).command).toEqual({ kind: 'write', box: 'fullHouse' });
  });

  it('the phone shows the card and the dice on request (P-1)', () => {
    expect(next(START, game().view(), { kind: 'showCard' }).selection).toEqual(sel({ focus: 'card' }));
    expect(next(sel({ focus: 'card', box: 'aces' }), rolled(), { kind: 'showDice' }).selection).toEqual(START);
  });
});

describe('selection — what is not allowed now does nothing', () => {
  const quiet = (s: Selection, view: MatchView, input: Input) => expect(next(s, view, input)).toEqual({ selection: s, command: null });

  it('before the first roll: no die to move to, hold or tap, no card to enter', () => {
    const view = game().view();
    for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Escape'] as const) quiet(START, view, key(k));
    quiet(START, view, { kind: 'tapDie', die: 0 });
    quiet(START, view, { kind: 'tapBox', box: 'chance' });
    quiet(START, view, { kind: 'confirm' });
  });

  it('after the third roll the dice can be neither held nor released', () => {
    const view = rolled(3);
    quiet(START, view, key('Space'));
    quiet(START, view, { kind: 'tapDie', die: 0 });
  });

  it('a written box or one the Joker forbids cannot be chosen or written', () => {
    const g = game();
    g.match.seats[0]?.card.write('fullHouse', 25);
    g.turns.begin().roll();
    const view = g.view();
    quiet(START, view, { kind: 'tapBox', box: 'fullHouse' });
    const stale: Selection = sel({ focus: 'card', box: 'fullHouse' as BoxId });
    quiet(stale, view, key('Enter'));
    quiet(stale, view, { kind: 'confirm' });
  });

  it('play again is not offered mid-match', () => {
    quiet(START, rolled(), { kind: 'again' });
  });

  it('the card with no box chosen: Enter and confirm write nothing', () => {
    quiet(sel({ focus: 'card' }), rolled(), { kind: 'confirm' });
    quiet(sel({ focus: 'card' }), game().view(), key('Enter'));
  });
});

describe('selection — the match is over (D-025)', () => {
  function over(): MatchView {
    const match = new Match({ rules: classicRules, mode: scriptedMode(Array.from({ length: 13 }, () => [dice('33355')])), lineUp: ['human'], seed: 1 });
    const turns = new TurnController(match);
    for (let r = 0; r < 13; r += 1) {
      turns.begin().roll();
      const open = matchView(match, turns.turn, 'classic').sections.flatMap((s) => s.boxes).find((b) => b.state.kind === 'open');
      if (open) turns.finish(open.box);
    }
    return matchView(match, turns.turn, 'classic');
  }

  it('Enter and the button play again', () => {
    const view = over();
    expect(next(sel({ focus: 'card', die: 2 }), view, key('Enter'))).toEqual({ selection: START, command: { kind: 'again' } });
    expect(next(START, view, { kind: 'again' }).command).toEqual({ kind: 'again' });
  });

  it('every other key and tap does nothing', () => {
    const view = over();
    for (const k of ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Escape'] as const) {
      expect(next(START, view, key(k)).command).toBeNull();
    }
    expect(next(START, view, { kind: 'roll' }).command).toBeNull();
    expect(next(START, view, { kind: 'tapBox', box: 'aces' }).command).toBeNull();
  });
});

describe('chosenBox', () => {
  it('gives the chosen box with its score and the total it leaves', () => {
    expect(chosenBox(rolled(), sel({ focus: 'card', box: 'fullHouse' }))).toEqual({ box: 'fullHouse', kind: 'open', score: 25, totalAfter: 25 });
  });

  it('gives none with no box chosen, or one that cannot be written now', () => {
    expect(chosenBox(rolled(), START)).toBeNull();
    expect(chosenBox(game().view(), sel({ focus: 'card', box: 'fullHouse' }))).toBeNull();
  });
});
