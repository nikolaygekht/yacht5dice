// Test support: App opened straight on a match whose session the test made (the address's way in,
// D-041), so a test drives the session it holds.
import type { MatchSession } from '../../src/match/MatchSession';
import { DEFAULT_SETUP } from '../../src/menu/setup';
import { matchOf, type Screen } from '../../src/navigation';

export function matchProps(session: MatchSession): { start: Screen; play: () => MatchSession } {
  return { start: matchOf(DEFAULT_SETUP), play: () => session };
}
