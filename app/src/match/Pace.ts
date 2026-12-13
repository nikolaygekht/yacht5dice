// Boundary: the beat of a bot's turn on screen — one step shown, then the next (D-028: about 0.7 s,
// tuned by hand; the player's pace in Settings, D-051, read at each beat). The clock's only
// appearance; a test gives a pace it controls.
export interface Pace {
  /** Resolves when the beat has passed. */
  wait(): Promise<void>;
}

/** `ms` the beat, or a function giving it when each beat begins. */
export function timerPace(ms: number | (() => number)): Pace {
  const beat = typeof ms === 'number' ? () => ms : ms;
  return { wait: () => new Promise((resolve) => setTimeout(resolve, beat())) };
}
