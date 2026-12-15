// Boundary: the beat of a bot's turn on screen — one step shown, then the next (D-028: about 0.7 s,
// tuned by hand; the player's pace in Settings, D-051, read at each beat). A beat after a roll lasts
// until the dice land, if they take longer (D-059). The clock's only appearance; a test gives a pace
// it controls.
export interface Pace {
  /** Resolves when the beat has passed — not before `atLeast` ms, the rolled dice's landing. */
  wait(atLeast?: number): Promise<void>;
}

/**
 * `ms` the beat, or a function giving it when each beat begins; `moving` — whether dice move at all
 * (not under reduced motion, D-059): when they do not, there is no landing to wait for.
 */
export function timerPace(ms: number | (() => number), moving: () => boolean = () => false): Pace {
  const beat = typeof ms === 'number' ? () => ms : ms;
  return { wait: (atLeast = 0) => new Promise((resolve) => setTimeout(resolve, Math.max(beat(), moving() ? atLeast : 0))) };
}
