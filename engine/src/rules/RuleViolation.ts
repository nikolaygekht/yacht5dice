// Entity (rule): the error thrown when an action breaks a rule of the game. A correct caller never
// sees one; it exists so that a wrong caller fails loudly instead of corrupting a match.

export type RuleCode =
  | 'rollLimit' // a fourth roll (§2.2)
  | 'allHeld' // a roll with all five dice held (§2.2)
  | 'dieLocked' // holding or releasing after the turn's last roll (§2.3)
  | 'dieHeld' // a new face for a held die (§2.1)
  | 'boxFilled' // a box written twice (§2.2)
  | 'boxNotInMode' // a box or bonus this mode does not have
  | 'boxNotLegal' // a box outside the legal set — the Joker (§6.1)
  | 'lineUp' // a line-up the mode does not allow (§7)
  | 'matchOver' // an action after the last turn of the match
  | 'turnOpen' // a turn begun while another is open
  | 'noTurn' // a turn finished that was never begun
  | 'notRolled' // a turn finished before its first roll (§2.1)
  | 'boxNotWritten' // the turn passed on before the seat on turn wrote its box (§2.1, step 4)
  | 'notBot' // the bot asked to play a person's turn
  | 'decisionDue'; // the bot's first roll asked for when its turn already rolled and awaits a decision

export class RuleViolation extends Error {
  readonly rule: RuleCode;

  constructor(rule: RuleCode, message: string) {
    super(message);
    this.name = 'RuleViolation';
    this.rule = rule;
  }
}
