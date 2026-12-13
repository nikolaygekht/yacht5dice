// Test support: sessions as the tests play them — the page deciding (LocalDecider), beats at once
// unless a test brings its own pace.
import type { ModeRules } from '@yacht/engine';
import type { Decider } from '../../src/bot/Decider';
import { LocalDecider } from '../../src/bot/LocalDecider';
import type { RulesName } from '../../src/launch';
import type { OpponentId } from '../../src/match/lineUp';
import { MatchSession } from '../../src/match/MatchSession';
import type { Pace } from '../../src/match/Pace';
import type { SeedSource } from '../../src/seed';
import type { Act } from '../../src/save/record';
import { instantPace } from './paces';
import { soloLineUp, versusLineUp } from './views';

interface Options {
  readonly rules: RulesName;
  readonly seed?: number;
  readonly seeds?: SeedSource;
  readonly mode?: ModeRules;
  readonly opponent?: OpponentId | null;
  readonly decider?: Decider;
  readonly pace?: Pace;
  readonly debug?: boolean;
  /** A kept match's actions to start from (D-047). */
  readonly acts?: readonly Act[];
}

export function session({ rules, seed = 1, seeds = () => 2, mode, opponent = null, decider = new LocalDecider(), pace = instantPace, debug = false, acts }: Options): MatchSession {
  return new MatchSession({ rules, lineUp: opponent === null ? soloLineUp : versusLineUp(opponent), debug, seed, seeds, decider, pace, ...(mode ? { mode } : {}), ...(acts ? { acts } : {}) });
}
