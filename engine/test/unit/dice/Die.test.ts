import { describe, expect, it } from 'vitest';
import { Die } from '../../../src/dice/Die';
import { violation } from '../../support/violation';

describe('Die', () => {
  it('shows the face and colour it landed on, not held', () => {
    const d = new Die({ face: 4, color: 2 });
    expect(d.value).toEqual({ face: 4, color: 2 });
    expect(d.held).toBe(false);
  });

  it('can be held and released', () => {
    const d = new Die({ face: 4, color: 2 });
    d.hold();
    expect(d.held).toBe(true);
    d.release();
    expect(d.held).toBe(false);
  });

  it('takes a new face when not held', () => {
    const d = new Die({ face: 4, color: 2 });
    d.land({ face: 6, color: 0 });
    expect(d.value).toEqual({ face: 6, color: 0 });
  });

  it('a held die keeps its face and colour (§1, §2.1)', () => {
    const d = new Die({ face: 4, color: 2 });
    d.hold();
    expect(violation(() => d.land({ face: 6, color: 0 }))).toBe('dieHeld');
    expect(d.value).toEqual({ face: 4, color: 2 });
  });

  it('once locked, can be neither held nor released (§2.3)', () => {
    const free = new Die({ face: 1, color: 0 });
    free.lock();
    expect(free.canHold).toBe(false);
    expect(violation(() => free.hold())).toBe('dieLocked');
    expect(free.held).toBe(false);

    const held = new Die({ face: 1, color: 0 });
    held.hold();
    held.lock();
    expect(violation(() => held.release())).toBe('dieLocked');
    expect(held.held).toBe(true);
  });

  it('can be held while not locked', () => {
    expect(new Die({ face: 1, color: 0 }).canHold).toBe(true);
  });
});
