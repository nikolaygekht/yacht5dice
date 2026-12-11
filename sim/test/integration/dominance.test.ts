// runDominance over a few duels in process (step 013): every hold with one roll left by a bot that
// looks ahead is judged, and the tallies add up.
import { describe, expect, it } from 'vitest';
import { classicTables, lekha, magistr, margo } from '@yacht/engine';
import { InProcessRunner } from '../../src/runner';
import { runDominance } from '../../src/runDominance';

describe('runDominance', { timeout: 120_000 }, () => {
  it('judges the holds of every profile and of the Magister, and the tallies add up', async () => {
    const tallies = await runDominance(new InProcessRunner(), { mode: 'classic', profiles: [lekha, margo, magistr], tables: classicTables, runSeed: 7, duels: 4 });
    const by = (key: string) => tallies.find((t) => t.key === key);
    for (const id of ['lekha', 'margo', 'magistr']) expect(by(id)?.holds).toBeGreaterThan(0);
    const all = ['criterion', 'layer1', 'quirk'].reduce((s, b) => s + (by(`all by ${b}`)?.holds ?? 0), 0);
    const perProfile = ['lekha', 'margo', 'magistr'].reduce((s, id) => s + (by(id)?.holds ?? 0), 0);
    expect(all).toBe(perProfile);
    for (const t of tallies) {
      expect(t.dominated).toBeLessThanOrEqual(t.holds);
      expect(t.low).toBeLessThanOrEqual(t.high);
    }
    expect(by('all by quirk')?.dominated ?? 0).toBe(0); // a quirk's decision is counted apart, never judged
  });
});
