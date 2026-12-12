// Test seam: modes whose dice are written in the test — turn by turn, roll by roll — so
// a known roll gives scores worked out by hand from GAME-DESIGN.md (DESIGN.md §Seams).
import type { DieColor, DieValue, Face, ModeRules, RollNumber, DieIndex } from '@yacht/engine';

/** Five dice: faces as digits, colours as r / g / b (red by default) — `dice('33355', 'rrggb')`. */
export function dice(faces: string, colors = 'rrrrr'): DieValue[] {
  const colorOf: Record<string, DieColor> = { r: 0, g: 1, b: 2 };
  return [...faces].map((f, i) => ({ face: Number(f) as Face, color: colorOf[colors[i] ?? 'r'] ?? 0 }));
}

/** Each turn is its rolls in order; each roll gives the dice at all five positions. */
export type Script = readonly (readonly DieValue[][])[];

export function scriptedMode(script: Script): ModeRules {
  return {
    allows: (lineUp) => lineUp.length === 1,
    dice: () => ({
      sourceFor: (_seat: number, round: number) => ({
        dieFor: (roll: RollNumber, index: DieIndex): DieValue => {
          const value = script[round - 1]?.[roll - 1]?.[index];
          if (!value) throw new Error(`the script has no die for round ${round}, roll ${roll}, die ${index}`);
          return value;
        },
      }),
    }),
    opponentsAtRoundStart: false,
  };
}

/** A Battle whose dice are written in the test: the person's script, then the bot's — seat by seat. */
export function scriptedBattle(person: Script, bot: Script): ModeRules {
  const scripts = [person, bot];
  return {
    allows: (lineUp) => lineUp.length === 2 && lineUp[0] === 'human' && lineUp[1] === 'bot',
    dice: () => ({
      sourceFor: (seat: number, round: number) => ({
        dieFor: (roll: RollNumber, index: DieIndex): DieValue => {
          const value = scripts[seat]?.[round - 1]?.[roll - 1]?.[index];
          if (!value) throw new Error(`the script has no die for seat ${seat}, round ${round}, roll ${roll}, die ${index}`);
          return value;
        },
      }),
    }),
    opponentsAtRoundStart: false,
  };
}

/** Any line-up of `scripts.length` seats, each its own written dice — two people face to face (D-042). */
export function scriptedSeats(...scripts: Script[]): ModeRules {
  return {
    allows: (lineUp) => lineUp.length === scripts.length,
    dice: () => ({
      sourceFor: (seat: number, round: number) => ({
        dieFor: (roll: RollNumber, index: DieIndex): DieValue => {
          const value = scripts[seat]?.[round - 1]?.[roll - 1]?.[index];
          if (!value) throw new Error(`the script has no die for seat ${seat}, round ${round}, roll ${roll}, die ${index}`);
          return value;
        },
      }),
    }),
    opponentsAtRoundStart: false,
  };
}
