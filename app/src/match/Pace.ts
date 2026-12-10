// Boundary: the beat of a bot's turn on screen — one step shown, then the next (D-028: about 0.7 s,
// tuned by hand). The clock's only appearance; a test gives a pace it controls.
export interface Pace {
  /** Resolves when the beat has passed. */
  wait(): Promise<void>;
}

export function timerPace(ms: number): Pace {
  return { wait: () => new Promise((resolve) => setTimeout(resolve, ms)) };
}
