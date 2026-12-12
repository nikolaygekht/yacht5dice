// Test support: the view's setup for the line-ups the tests play — made as the menus make them
// (`lineUpOf`); what they are is asserted on their own in setup.test.
import type { RulesName } from '../../src/launch';
import type { LineUp, OpponentId } from '../../src/match/lineUp';
import type { ViewSetup } from '../../src/match/matchView';
import { DEFAULT_SETUP, lineUpOf } from '../../src/menu/setup';

export const soloLineUp: LineUp = lineUpOf({ ...DEFAULT_SETUP, mode: 'freeGame', players: 'solo' });
export const versusLineUp = (opponent: OpponentId): LineUp => lineUpOf({ ...DEFAULT_SETUP, mode: 'battle', opponent });

export const solo = (rules: RulesName): ViewSetup => ({ rules, lineUp: soloLineUp, debug: false });

export const versus = (rules: RulesName, opponent: OpponentId, debug = false): ViewSetup => ({ rules, lineUp: versusLineUp(opponent), debug });

/** Two people face to face, in this turn order (D-042). */
export const faceToFace = (rules: RulesName, first = 'Anna', second = 'Ben'): ViewSetup => ({
  rules,
  lineUp: { mode: 'freeGame', seats: [{ kind: 'person', name: first }, { kind: 'person', name: second }] },
  debug: false,
});
