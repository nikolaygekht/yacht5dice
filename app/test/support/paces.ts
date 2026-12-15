// Test seam: paces the tests control (DESIGN.md §Seams) — none waits on the clock.
import type { Pace } from '../../src/match/Pace';

/** Every beat passes at once. */
export const instantPace: Pace = { wait: () => Promise.resolve() };

/** Beats pass only when the test says. */
export class ManualPace implements Pace {
  readonly #waiting: (() => void)[] = [];
  /** Each beat's `atLeast`, in the order the beats began: the landings asked for (D-059). */
  readonly asked: number[] = [];

  wait(atLeast = 0): Promise<void> {
    this.asked.push(atLeast);
    return new Promise((resolve) => this.#waiting.push(resolve));
  }

  /** Beats begun and not yet passed. */
  get pending(): number {
    return this.#waiting.length;
  }

  /** Passes the oldest beat waiting. */
  beat(): void {
    this.#waiting.shift()?.();
  }
}

/** Lets every pending promise and timer of 0 ms run. */
export const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
