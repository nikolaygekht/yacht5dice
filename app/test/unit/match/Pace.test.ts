import { afterEach, describe, expect, it, vi } from 'vitest';
import { timerPace } from '../../../src/match/Pace';

afterEach(() => {
  vi.useRealTimers();
});

describe('timerPace', () => {
  it('passes a beat after its milliseconds, not before (D-028)', async () => {
    vi.useFakeTimers();
    let passed = false;
    void timerPace(700).wait().then(() => (passed = true));

    await vi.advanceTimersByTimeAsync(699);
    expect(passed).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(passed).toBe(true);
  });

  it('reads its beat at each wait: a pace changed in Settings applies to the next step (D-051)', async () => {
    vi.useFakeTimers();
    let ms = 700;
    const pace = timerPace(() => ms);
    let passed = false;
    ms = 350;
    void pace.wait().then(() => (passed = true));
    await vi.advanceTimersByTimeAsync(350);
    expect(passed).toBe(true);
  });
});
