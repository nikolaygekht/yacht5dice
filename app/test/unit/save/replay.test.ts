// A kept match is its seed and its actions (D-047): played again on a new match of the same seed
// they give the same match — the same cards, the same turn, the same dice on the table — at every
// point of a whole match, in every mode and both rule sets (layer 1). An action the match refuses
// throws: such a record no longer plays.
import { describe, expect, it } from 'vitest';
import { DIE_INDEXES, Match, ScoringController, TurnController, classicRules, colorRules, type DiceSet, type RulesConfig, type ScoreOption } from '@yacht/engine';
import { modeRules, type ModeName } from '../../../src/match/lineUp';
import type { Act } from '../../../src/save/record';
import { replay } from '../../../src/save/replay';

type Kinds = ('human' | 'bot')[];
const make = (rules: RulesConfig, mode: ModeName, lineUp: Kinds, seed: number) => new Match({ rules, mode: modeRules(mode), lineUp, seed });

/** Everything a player sees of a match: each card's boxes and bonuses, whose turn, the dice and their holds. */
function seen(match: Match, turns: TurnController): string {
  const cards = match.seats.map((s) => [match.rules.boxes.map((b) => s.card.score(b)), s.card.totals]);
  const dice = turns.turn?.dice;
  return JSON.stringify({ cards, current: match.current, rolls: turns.turn?.rollsUsed ?? null, dice: dice?.values ?? null, held: dice ? DIE_INDEXES.map((i) => dice.get(i).held) : null });
}

/** A whole match by a fixed policy that holds dice and rolls again: the actions, and what was seen after each. */
function played(rules: RulesConfig, mode: ModeName, lineUp: Kinds, seed: number): { acts: Act[]; views: string[] } {
  const match = make(rules, mode, lineUp, seed);
  const turns = new TurnController(match);
  const scoring = new ScoringController(rules);
  const acts: Act[] = [];
  const views: string[] = [];
  const act = (a: Act) => {
    acts.push(a);
    views.push(seen(match, turns));
  };
  let n = 0;
  while (!match.isOver) {
    const rolls = turns.begin();
    rolls.roll();
    act({ kind: 'roll', keep: 0 });
    for (let again = 0; again < (n % 3); again += 1) {
      const keep = (n * 7 + again * 11) % 31; // never all five
      for (const i of DIE_INDEXES) if ((keep >> i) & 1) (rolls.dice as DiceSet).get(i).hold(); else (rolls.dice as DiceSet).get(i).release();
      rolls.roll();
      act({ kind: 'roll', keep });
    }
    const options = scoring.options((rolls.dice as DiceSet).values, match.onTurn.card);
    const box = (options[n % options.length] as ScoreOption).box;
    turns.finish(box);
    act({ kind: 'write', box });
    n += 1;
  }
  return { acts, views };
}

const CASES: [string, RulesConfig, ModeName, Kinds][] = [
  ['Classic solo', classicRules, 'freeGame', ['human']],
  ['Color face to face', colorRules, 'freeGame', ['human', 'human']],
  ['Classic Battle', classicRules, 'battle', ['human', 'bot']],
  ['Color Duplicate', colorRules, 'duplicate', ['human', 'bot']],
];

describe('replay — a record plays again into the same match (D-047)', () => {
  it.each(CASES)('%s: at every point, the same cards, turn and dice', (_name, rules, mode, lineUp) => {
    const seed = 20261212;
    const { acts, views } = played(rules, mode, lineUp, seed);
    for (let k = 1; k <= acts.length; k += 1) {
      const match = make(rules, mode, lineUp, seed);
      const turns = new TurnController(match);
      replay(turns, acts.slice(0, k));
      expect(seen(match, turns), `after ${k} of ${acts.length}`).toBe(views[k - 1]);
    }
  });

  it('an action the match refuses throws: a write into a written box, a fourth roll, a hold before the first roll', () => {
    const fresh = () => new TurnController(make(classicRules, 'freeGame', ['human'], 1));
    expect(() => replay(fresh(), [{ kind: 'roll', keep: 0 }, { kind: 'write', box: 'chance' }, { kind: 'roll', keep: 0 }, { kind: 'write', box: 'chance' }])).toThrow();
    expect(() => replay(fresh(), [{ kind: 'roll', keep: 0 }, { kind: 'roll', keep: 1 }, { kind: 'roll', keep: 1 }, { kind: 'roll', keep: 1 }])).toThrow();
    expect(() => replay(fresh(), [{ kind: 'roll', keep: 3 }])).toThrow();
  });
});
