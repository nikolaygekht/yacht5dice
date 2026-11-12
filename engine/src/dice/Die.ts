// Entity (thing): one die — its face, its colour, whether it is held. It guards its own rules:
// a held die keeps its face and colour (GAME-DESIGN §1, §2.1); after the turn's last roll it is
// locked and can be neither held nor released (§2.3).
import { RuleViolation } from '../rules/RuleViolation';

export type Face = 1 | 2 | 3 | 4 | 5 | 6;
/** red = 0, green = 1, blue = 2 (§1). Every die has one; Classic ignores it (§5). */
export type DieColor = 0 | 1 | 2;

export interface DieValue {
  readonly face: Face;
  readonly color: DieColor;
}

/** Five dice as values — what the rules read. */
export type Roll = readonly [DieValue, DieValue, DieValue, DieValue, DieValue];

export class Die {
  #value: DieValue;
  #held = false;
  #locked = false;

  constructor(value: DieValue) {
    this.#value = value;
  }

  get value(): DieValue {
    return this.#value;
  }

  get held(): boolean {
    return this.#held;
  }

  /** Whether hold and release are allowed now. */
  get canHold(): boolean {
    return !this.#locked;
  }

  hold(): void {
    this.#ensureUnlocked();
    this.#held = true;
  }

  release(): void {
    this.#ensureUnlocked();
    this.#held = false;
  }

  /** The die comes to rest on a new face. */
  land(value: DieValue): void {
    if (this.#held) throw new RuleViolation('dieHeld', 'a held die keeps its face and colour');
    this.#value = value;
  }

  /** The turn's last roll is made: holds are final. */
  lock(): void {
    this.#locked = true;
  }

  #ensureUnlocked(): void {
    if (this.#locked) throw new RuleViolation('dieLocked', 'the turn has no rolls left');
  }
}
