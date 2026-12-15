// The match while the dice are in the air (D-059): the result is not shown before they land.
import { describe, expect, it } from 'vitest';
import { Match, TurnController, classicRules } from '@yacht/engine';
import { withheld } from '../../../src/match/landing';
import { matchView } from '../../../src/match/matchView';
import { dice, scriptedMode } from '../../support/scripted';
import { solo } from '../../support/views';

function rolled() {
  const match = new Match({ rules: classicRules, mode: scriptedMode(Array.from({ length: 13 }, () => [dice('33355'), dice('33355')])), lineUp: ['human'], seed: 1 });
  const turns = new TurnController(match);
  turns.begin().roll();
  turns.finish('chance');
  turns.begin().roll();
  return matchView(match, turns.turn, solo('classic'));
}

describe('withheld', () => {
  it('nothing rolls, no die can be held, no open box shows its "+N", no best box', () => {
    const view = rolled();
    expect(view.canRoll).toBe(true); // as the engine has it
    const w = withheld(view);
    expect(w.canRoll).toBe(false);
    expect(w.dice?.every((d) => !d.canHold)).toBe(true);
    expect(w.sections.flatMap((s) => s.boxes).some((b) => b.state.kind === 'open')).toBe(false);
    expect(w.best).toEqual([]);
  });

  it('what was written, the totals and the dice themselves stay', () => {
    const view = rolled();
    const w = withheld(view);
    const states = (v: typeof view) => v.sections.flatMap((s) => s.boxes).filter((b) => b.state.kind === 'written');
    expect(states(w)).toEqual(states(view));
    expect(w.totals).toEqual(view.totals);
    expect(w.dice?.map((d) => [d.face, d.color, d.held])).toEqual(view.dice?.map((d) => [d.face, d.color, d.held]));
    expect(w.rollsUsed).toBe(view.rollsUsed);
  });
});
