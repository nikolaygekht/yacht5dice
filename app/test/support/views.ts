// Test support: the view's setup for the line-ups the tests play.
import type { RulesName } from '../../src/launch';
import { lineUpFor, type OpponentId } from '../../src/match/lineUp';
import type { ViewSetup } from '../../src/match/matchView';

export const solo = (rules: RulesName): ViewSetup => ({ rules, lineUp: lineUpFor(null), debug: false });

export const versus = (rules: RulesName, opponent: OpponentId, debug = false): ViewSetup => ({ rules, lineUp: lineUpFor(opponent), debug });
