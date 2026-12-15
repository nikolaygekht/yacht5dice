// A roll's motion (UI.md §4, D-059): the rolled dice land one after another, the first at 0.45 s,
// 60 ms apart; held dice stay still; under reduced motion nothing waits (motionPreference).
import { describe, expect, it } from 'vitest';
import { FIRST_LANDS_MS, NEXT_LANDS_MS, keptBits, landingMs, rollMotion } from '../../../src/match/rollMotion';
import { reducedMotion } from '../../../src/match/motionPreference';

describe('rollMotion', () => {
  it('the numbers of UI.md §4: the first at 450 ms, 60 ms apart — about 0.7 s for five', () => {
    expect([FIRST_LANDS_MS, NEXT_LANDS_MS]).toEqual([450, 60]);
    expect(landingMs(5)).toBe(690);
  });

  it('the first roll of a turn: every die tumbles, landing in turn', () => {
    const m = rollMotion(1, 0);
    expect(m.dice.map((d) => d?.lands)).toEqual([450, 510, 570, 630, 690]);
    expect(m.landed).toBe(690);
    expect(m.dice.every((d) => d?.id === 1)).toBe(true);
  });

  it('held dice stay still; the rolled ones land in turn, from the first', () => {
    const m = rollMotion(2, keptBits([true, false, true, false, false]));
    expect(m.dice.map((d) => d?.lands ?? null)).toEqual([null, 450, null, 510, 570]);
    expect(m.landed).toBe(570);
  });

  it('all five held: nothing moves, nothing to wait for', () => {
    expect(rollMotion(3, 0b11111)).toEqual({ id: 3, dice: [null, null, null, null, null], landed: 0 });
    expect(landingMs(0)).toBe(0);
  });
});

describe('reducedMotion — the system’s preference', () => {
  const media = (reduce: boolean) => ({ matchMedia: (q: string) => ({ matches: reduce && q === '(prefers-reduced-motion: reduce)' }) });

  it('as the system says', () => {
    expect(reducedMotion(media(true))).toBe(true);
    expect(reducedMotion(media(false))).toBe(false);
  });

  it('no matchMedia (jsdom, Node): reduced — nothing moves, nothing waits', () => {
    expect(reducedMotion({})).toBe(true);
  });
});
