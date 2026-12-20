// Entity (rule): the dice space of a mode (GAME-DESIGN §8.4) — every multiset of up to five dice
// over the mode's faces, each with a dense index. Classic's dice have 6 faces; Color's have 18, a
// value and a colour (§1). Order does not matter to any box, so the search works on these multisets.
// Indexes run by size: the empty multiset first, the five-dice ones last.
import type { DieValue, Face, DieColor, Roll } from '../dice/Die';
import type { RulesMode } from './profile';

const DICE = 5;
/** A multiset as one number: the count of each face is a base-6 digit (at most five dice, no carry). */
const BASE = 6;

export interface DiceSpace {
  /** How many faces a die has here: 6 or 18. */
  readonly symbols: number;
  /** How many multisets of 0…5 dice. */
  readonly count: number;
  readonly empty: number;
  /** The five-dice multisets, ascending. */
  readonly full: Int32Array;
  size(k: number): number;
  /** The multiset `k` with one more die showing `symbol`; `k` has fewer than five dice. */
  add(k: number, symbol: number): number;
  /** The multiset of the dice `mask` holds (bit i: die i). */
  held(dice: Roll, mask: number): number;
  /** A five-dice multiset as a roll, ascending by face, then red, green, blue. */
  roll(k: number): Roll;
  /** The sub-multisets of a five-dice multiset — the whole first, then fewer — each once. */
  subsets(k: number): Int32Array;
  /** For five dice: which of the 252 face multisets they show, colours aside. */
  faces(k: number): number;
  /** For five dice: which of the colour multisets they show, faces aside — 21 in Color, 1 in Classic. */
  colours(k: number): number;
  /** For five dice: all five show one face. */
  isYacht(k: number): boolean;
}

/** Built anew on every call; `spaceFor` is the one the bot uses. */
export function buildSpace(mode: RulesMode): DiceSpace {
  return new Space(mode === 'color' ? 18 : 6);
}

const SPACES = new Map<RulesMode, DiceSpace>();

/** The mode's space, built once. */
export function spaceFor(mode: RulesMode): DiceSpace {
  let space = SPACES.get(mode);
  if (!space) {
    space = buildSpace(mode);
    SPACES.set(mode, space);
  }
  return space;
}

class Space implements DiceSpace {
  readonly symbols: number;
  readonly count: number;
  readonly empty = 0;
  readonly full: Int32Array;
  readonly #place: number[] = [];
  readonly #codes: number[] = [];
  readonly #sizes: number[] = [];
  readonly #index = new Map<number, number>();
  readonly #add: Int32Array;
  readonly #subsets: Int32Array[] = [];
  readonly #faces: number[] = [];
  readonly #colours: number[] = [];
  readonly #yacht: boolean[] = [];

  constructor(symbols: number) {
    this.symbols = symbols;
    for (let x = 0, p = 1; x < symbols; x++, p *= BASE) this.#place.push(p);
    for (let size = 0; size <= DICE; size++) this.#enumerate(0, size, size, 0);
    this.count = this.#codes.length;

    this.#add = new Int32Array(this.count * symbols); // set below the five-dice ones, never read there
    const full: number[] = [];
    const faceIds = new Map<number, number>();
    const colourIds = new Map<number, number>();
    const idOf = (ids: Map<number, number>, code: number) => {
      let id = ids.get(code);
      if (id === undefined) {
        id = ids.size;
        ids.set(code, id);
      }
      return id;
    };
    this.#codes.forEach((code, k) => {
      if (this.size(k) === DICE) {
        full.push(k);
        this.#subsets[k] = this.#subsetsOf(code);
        // the same counts, by face alone and by colour alone
        let faces = 0;
        let colours = 0;
        this.#counts(code).forEach((c, x) => {
          const { face, color } = this.#dieOf(x);
          faces += c * this.#placeOf(face - 1);
          colours += c * this.#placeOf(color);
        });
        this.#faces[k] = idOf(faceIds, faces);
        this.#colours[k] = idOf(colourIds, colours);
        this.#yacht[k] = this.#counts(faces).includes(DICE);
        return;
      }
      for (let x = 0; x < symbols; x++) this.#add[k * symbols + x] = this.#indexOf(code + this.#placeOf(x));
    });
    this.full = Int32Array.from(full);
  }

  size(k: number): number {
    return this.#sizes[k] as number;
  }

  add(k: number, symbol: number): number {
    return this.#add[k * this.symbols + symbol] as number;
  }

  held(dice: Roll, mask: number): number {
    let code = 0;
    dice.forEach((d, i) => {
      if ((mask >> i) & 1) code += this.#placeOf(this.#symbolOf(d));
    });
    return this.#indexOf(code);
  }

  roll(k: number): Roll {
    const dice: DieValue[] = [];
    this.#counts(this.#codes[k] as number).forEach((c, x) => {
      for (let i = 0; i < c; i++) dice.push(this.#dieOf(x));
    });
    return dice as unknown as Roll; // five dice: k is a five-dice multiset
  }

  subsets(k: number): Int32Array {
    return this.#subsets[k] as Int32Array;
  }

  faces(k: number): number {
    return this.#faces[k] as number;
  }

  colours(k: number): number {
    return this.#colours[k] as number;
  }

  isYacht(k: number): boolean {
    return this.#yacht[k] as boolean;
  }

  /** Every multiset of `left` more dice over faces `x`…, after the counts already in `code`. */
  #enumerate(x: number, left: number, size: number, code: number): void {
    if (x === this.symbols - 1) {
      const full = code + left * this.#placeOf(x);
      this.#index.set(full, this.#codes.length);
      this.#codes.push(full);
      this.#sizes.push(size);
      return;
    }
    for (let c = left; c >= 0; c--) this.#enumerate(x + 1, left - c, size, code + c * this.#placeOf(x));
  }

  #subsetsOf(code: number): Int32Array {
    let codes = [0];
    this.#counts(code).forEach((c, x) => {
      if (c === 0) return; // adds nothing; skipping it halves the Color build (169 → 78 ms)
      const next: number[] = [];
      for (const prefix of codes) for (let h = c; h >= 0; h--) next.push(prefix + h * this.#placeOf(x));
      codes = next;
    });
    return Int32Array.from(codes, (sub) => this.#indexOf(sub));
  }

  #counts(code: number): number[] {
    const counts: number[] = [];
    for (let x = 0; x < this.symbols; x++) {
      const c = code % BASE;
      counts.push(c);
      code = (code - c) / BASE;
    }
    return counts;
  }

  #symbolOf(d: DieValue): number {
    return this.symbols === 6 ? d.face - 1 : (d.face - 1) * 3 + d.color;
  }

  #dieOf(x: number): DieValue {
    return this.symbols === 6
      ? { face: (x + 1) as Face, color: 0 }
      : { face: (Math.floor(x / 3) + 1) as Face, color: (x % 3) as DieColor };
  }

  #placeOf(x: number): number {
    return this.#place[x] as number;
  }

  #indexOf(code: number): number {
    return this.#index.get(code) as number; // every code built from at most five dice is in the space
  }
}
