import { describe, expect, it } from 'vitest';
import { battle, duplicate, freeGame, type SeatKind } from '../../../src/match/modes';

const H: SeatKind = 'human';
const B: SeatKind = 'bot';

describe('M7 — line-ups per mode (§7)', () => {
  it('Free game: one to four seats, any mix (§7.1)', () => {
    for (const lineUp of [[H], [B], [H, B], [B, H], [H, H], [H, B, B], [B, B, B, B], [H, H, H, H]]) {
      expect(freeGame.allows(lineUp)).toBe(true);
    }
    expect(freeGame.allows([])).toBe(false);
    expect(freeGame.allows([H, B, B, B, B])).toBe(false);
  });

  it.each([
    ['Battle', battle],
    ['Duplicate', duplicate],
  ] as const)('%s: the person, then one bot — nothing else (§7.2, §7.3)', (_name, mode) => {
    expect(mode.allows([H, B])).toBe(true);
    for (const lineUp of [[], [H], [B], [B, H], [H, H], [B, B], [H, B, B]]) {
      expect(mode.allows(lineUp)).toBe(false);
    }
  });
});
