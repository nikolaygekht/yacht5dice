// Entity (rule): the error thrown when an action breaks a rule of the game. A correct caller never
// sees one; it exists so that a wrong caller fails loudly instead of corrupting a match.

export type RuleCode =
  | 'rollLimit' // a fourth roll (§2.2)
  | 'allHeld' // a roll with all five dice held (§2.2)
  | 'dieLocked' // holding or releasing after the turn's last roll (§2.3)
  | 'dieHeld' // a new face for a held die (§2.1)
  | 'boxFilled' // a box written twice (§2.2)
  | 'boxNotInMode' // a box or bonus this mode does not have
  | 'boxNotLegal'; // a box outside the legal set — the Joker (§6.1)

export class RuleViolation extends Error {
  readonly rule: RuleCode;

  constructor(rule: RuleCode, message: string) {
    super(message);
    this.name = 'RuleViolation';
    this.rule = rule;
  }
}
