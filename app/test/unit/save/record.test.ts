import { describe, expect, it } from 'vitest';
import { parseRecord, type MatchRecord } from '../../../src/save/record';
import { keptMatch } from '../../../src/strings';

const good: MatchRecord = {
  format: 1,
  setup: { mode: 'battle', rules: 'color', opponent: 'margo', players: 'solo', names: ['', ''] },
  seed: 4_294_967_295,
  acts: [
    { kind: 'roll', keep: 0 },
    { kind: 'roll', keep: 30 },
    { kind: 'write', box: 'redFlush' },
  ],
};
/** `good` through JSON, as storage gives it back, with `patch` applied. */
const changed = (patch: (r: Record<string, unknown> & { setup: Record<string, unknown>; acts: Record<string, unknown>[] }) => void): unknown => {
  const r = JSON.parse(JSON.stringify(good)) as Parameters<typeof patch>[0];
  patch(r);
  return r;
};

describe('parseRecord — a kept match read back from storage, checked whole (D-047)', () => {
  it('a record comes back as it was', () => {
    expect(parseRecord(JSON.parse(JSON.stringify(good)))).toEqual(good);
  });

  it.each<[string, unknown]>([
    ['nothing', null],
    ['an array', []],
    ['another format', changed((r) => (r.format = 2))],
    ['an unknown mode', changed((r) => (r.setup.mode = 'tournament'))],
    ['unknown rules', changed((r) => (r.setup.rules = 'yatzy'))],
    ['an opponent not on the roster', changed((r) => (r.setup.opponent = 'nobody'))],
    ['unknown players', changed((r) => (r.setup.players = 'four'))],
    ['a name longer than 16', changed((r) => (r.setup.names = ['A'.repeat(17), '']))],
    ['one name', changed((r) => (r.setup.names = ['Anna']))],
    ['a fractional seed', changed((r) => (r.seed = 1.5))],
    ['a seed beyond 32 bits', changed((r) => (r.seed = 2 ** 32))],
    ['no actions', changed((r) => delete (r as Record<string, unknown>).acts)],
    ['an unknown action', changed((r) => r.acts.push({ kind: 'undo' }))],
    ['all five dice kept', changed((r) => r.acts.push({ kind: 'roll', keep: 31 }))],
    ['a negative keep', changed((r) => r.acts.push({ kind: 'roll', keep: -1 }))],
    ['a box of the other rules', changed((r) => (r.setup.rules = 'classic'))],
    ['a box that is no box', changed((r) => r.acts.push({ kind: 'write', box: 'nope' }))],
  ])('%s is refused', (_what, data) => {
    expect(parseRecord(data)).toBeNull();
  });
});

describe('keptMatch — the kept match in words, for the new game’s question (D-047)', () => {
  const kept = (setup: Partial<MatchRecord['setup']>, writes: number): MatchRecord => ({
    ...good,
    setup: { ...good.setup, ...setup },
    acts: Array.from({ length: writes }, () => ({ kind: 'write', box: 'chance' }) as const),
  });

  it('a Battle: the mode and the opponent, the turn being played of the rules’ rounds', () => {
    // 15 writes between two seats: 7 whole rounds and one seat into the 8th — turn 8 of Color's 17
    expect(keptMatch(kept({ mode: 'battle', rules: 'color', opponent: 'margo' }, 15))).toBe('Battle vs Margo, turn 8 of 17');
  });

  it('a Duplicate, face to face, solo', () => {
    expect(keptMatch(kept({ mode: 'duplicate', rules: 'classic', opponent: 'tema' }, 0))).toBe('Duplicate vs Timmy, turn 1 of 13');
    expect(keptMatch(kept({ mode: 'freeGame', rules: 'classic', players: 'faceToFace' }, 4))).toBe('Free game · face to face, turn 3 of 13');
    expect(keptMatch(kept({ mode: 'freeGame', rules: 'classic', players: 'solo' }, 4))).toBe('Free game, turn 5 of 13');
  });
});
