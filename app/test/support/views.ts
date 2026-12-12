// Test support: the view's setup for the line-ups the tests play.
import type { RulesName } from '../../src/launch';
import { lineUpFor, type OpponentId } from '../../src/match/lineUp';
import type { ViewSetup } from '../../src/match/matchView';

export const solo = (rules: RulesName): ViewSetup => ({ rules, lineUp: lineUpFor(null), debug: false });

export const versus = (rules: RulesName, opponent: OpponentId, debug = false): ViewSetup => ({ rules, lineUp: lineUpFor(opponent), debug });

/** Two people face to face, in this turn order (D-042). */
export const faceToFace = (rules: RulesName, first = 'Anna', second = 'Ben'): ViewSetup => ({
  rules,
  lineUp: { mode: 'freeGame', seats: [{ kind: 'person', name: first }, { kind: 'person', name: second }] },
  debug: false,
});
