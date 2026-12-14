// runDominance's tallies over judged holds given by a fake runner (step 029): who is played, how the
// holds are grouped — by profile, by the sign of λ, by who chose — and the counts, the interval and
// the points lost. playDominance's judging is tested on its own (integration).
import { describe, expect, it } from 'vitest';
import { classicTables, lekha, magistr, margo, type Profile } from '@yacht/engine';
import type { Judged } from '../../src/playDominance';
import type { DominanceRunner } from '../../src/runner';
import { runDominance } from '../../src/runDominance';
import { wilson } from '../../src/stats';

const j = (profile: string, lambda: -1 | 0 | 1, by: Judged['by'], lost = 0): Judged => ({ profile, lambda, by, dominated: lost > 0, lost });

/** Plays nothing: each duel of `profile` against the Magister returns `judged[profile.id]`. */
function fake(judged: Record<string, Judged[]>) {
  const asked: string[] = [];
  const runner: DominanceRunner = {
    dominance: (job, from, to) => {
      const [p, q] = job.profiles as readonly [Profile, Profile];
      asked.push(`${p.id} v ${q.id} ${from}…${to}`);
      return Promise.resolve([judged[p.id] ?? []]);
    },
  };
  return { runner, asked };
}

describe('runDominance — the tallies (step 013)', () => {
  it('plays each profile but the Magister against him, for the duels asked', async () => {
    const { runner, asked } = fake({});
    await runDominance(runner, { mode: 'classic', profiles: [lekha, magistr, margo], tables: classicTables, runSeed: 1, duels: 3 });
    expect(asked).toEqual(['lekha v magistr 0…3', 'margo v magistr 0…3']);
  });

  it('groups every judged hold five ways, and counts, bounds and averages each group', async () => {
    const { runner } = fake({
      lekha: [j('lekha', 1, 'criterion', 2), j('lekha', 1, 'layer1'), j('lekha', -1, 'quirk')],
      margo: [j('magistr', 0, 'criterion', 4), j('margo', -1, 'layer1')],
    });
    const tallies = await runDominance(runner, { mode: 'classic', profiles: [lekha, margo], tables: classicTables, runSeed: 1, duels: 1 });
    const by = new Map(tallies.map((t) => [t.key, t]));
    const counts = Object.fromEntries(tallies.map((t) => [t.key, [t.holds, t.dominated]]));
    expect(counts).toEqual({
      lekha: [3, 1],
      'lekha λ>0': [2, 1],
      'lekha λ<0': [1, 0],
      'lekha by criterion': [1, 1],
      'lekha by layer1': [1, 0],
      'lekha by quirk': [1, 0],
      magistr: [1, 1],
      'magistr λ=0': [1, 1],
      'magistr by criterion': [1, 1],
      margo: [1, 0],
      'margo λ<0': [1, 0],
      'margo by layer1': [1, 0],
      'all by criterion': [2, 2],
      'all by layer1': [2, 0],
      'all by quirk': [1, 0],
      'all λ>0': [2, 1],
      'all λ<0': [2, 0],
      'all λ=0': [1, 1],
    });
    expect(by.get('all by criterion')).toMatchObject({ ...wilson(2, 2), lost: 3 }); // (2 + 4) / 2
    expect(by.get('lekha')).toMatchObject({ ...wilson(1, 3), lost: 2 });
    expect(by.get('margo')?.lost).toBe(0); // none dominated: nothing lost
  });
});
