// Test support: dice written the way a person reads them.
import type { DieValue, Roll } from '../../src/dice/Die';
import type { DiceSource } from '../../src/dice/DiceSource';

const FACES = { '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6 } as const;
const COLORS = { r: 0, g: 1, b: 2 } as const;
/** Colours used where a test does not name them: two red, two green, one blue — no flush, no Color Full House. */
const DEFAULT_COLORS = [0, 1, 2, 0, 1] as const;

function isFace(c: string): c is keyof typeof FACES {
  return c in FACES;
}
function isColor(c: string): c is keyof typeof COLORS {
  return c in COLORS;
}

/** One die: `'5'`, or `'5r'` / `'5g'` / `'5b'` with its colour. */
export function die(token: string, position = 0): DieValue {
  const [f = '', c] = token;
  if (!isFace(f) || (c !== undefined && !isColor(c)) || token.length > 2) {
    throw new Error(`not a die: "${token}"`);
  }
  return { face: FACES[f], color: c === undefined ? (DEFAULT_COLORS[position] ?? 0) : COLORS[c] };
}

/** Five dice: `roll('3 3 3 5 5')`, `roll('6r 6r 6r 6r 6r')`. */
export function roll(text: string): Roll {
  const tokens = text.trim().split(/\s+/);
  const [a, b, c, d, e] = tokens.map((t, i) => die(t, i));
  if (tokens.length !== 5 || !a || !b || !c || !d || !e) {
    throw new Error(`not five dice: "${text}"`);
  }
  return [a, b, c, d, e];
}

/** A DiceSource that hands out the given dice in order, whatever is asked for. */
export function scriptedSource(text: string): DiceSource & { readonly left: number } {
  const dice = text
    .trim()
    .split(/\s+/)
    .map((t, i) => die(t, i % 5));
  let next = 0;
  return {
    dieFor() {
      const d = dice[next++];
      if (!d) throw new Error('the scripted dice ran out');
      return d;
    },
    get left() {
      return dice.length - next;
    },
  };
}

/** A die the way `die()` reads it: `'5r'`. */
export function text(d: DieValue): string {
  return `${d.face}${'rgb'[d.color]}`;
}
