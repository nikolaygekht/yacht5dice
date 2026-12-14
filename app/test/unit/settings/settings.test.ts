// The settings (D-051): the defaults, a pace's beat, and the settings read back from storage checked
// whole (layer 1).
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, beatMs, parseSettings, storedSettings, type Settings } from '../../../src/settings/settings';

describe('settings — the defaults and the pace', () => {
  it('Normal pace, every hint and the key line on', () => {
    expect(DEFAULT_SETTINGS).toEqual({ pace: 'normal', boxHints: true, bestHints: true, keys: true });
  });

  it('a beat: Slow 1.1 s, Normal 0.7 s (D-028), Fast 0.35 s', () => {
    expect([beatMs('slow'), beatMs('normal'), beatMs('fast')]).toEqual([1100, 700, 350]);
  });
});

describe('parseSettings — read back from storage, checked whole', () => {
  const good: Settings = { pace: 'fast', boxHints: false, bestHints: true, keys: false };
  const stored = (values: unknown, format: unknown = 1): unknown => JSON.parse(JSON.stringify({ format, values })) as unknown;

  it('settings come back as they were', () => {
    expect(parseSettings(JSON.parse(JSON.stringify(storedSettings(good))))).toEqual(good);
  });

  it.each<[string, unknown]>([
    ['nothing', null],
    ['another format', stored(good, 2)],
    ['no values', { format: 1 }],
    ['a pace that is none of the three', stored({ ...good, pace: 'instant' })],
    ['a switch as text', stored({ ...good, keys: 'yes' })],
    ['the box hints as text', stored({ ...good, boxHints: 'yes' })],
    ['the best-box hints as a number', stored({ ...good, bestHints: 1 })],
    ['a switch missing', stored({ pace: 'fast', boxHints: false, bestHints: true })],
  ])('%s is refused', (_, data) => {
    expect(parseSettings(data)).toBeNull();
  });
});
