// Test support: a card with some boxes already written.
import type { BoxId } from '../../src/rules/boxes';
import type { RulesConfig } from '../../src/rules/config';
import { Scorecard } from '../../src/result/Scorecard';

export function card(rules: RulesConfig, written: Partial<Record<BoxId, number>> = {}): Scorecard {
  const c = new Scorecard(rules);
  for (const [box, score] of Object.entries(written) as [BoxId, number][]) c.write(box, score);
  return c;
}
