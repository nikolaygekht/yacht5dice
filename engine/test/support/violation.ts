// Test support: the rule a RuleViolation names, or 'none' if the action went through.
import { RuleViolation } from '../../src/rules/RuleViolation';

export function violation(action: () => void): string {
  try {
    action();
  } catch (e) {
    if (e instanceof RuleViolation) return e.rule;
    throw e;
  }
  return 'none';
}
