// Controller: how often the bots choose a dominated hold (step 013) — every profile that looks ahead
// in duels against the Magister, the Magister's own holds judged too, every layer of randomness on;
// the judged holds tallied by profile, by the sign of λ_eff and by who chose (the criterion, layer 1,
// a quirk), with the points lost. A fixed number of duels per profile: the share's 95% interval is
// reported, not stopped on — the point is to tell a rate of a fraction of a percent from none.
import { magistr, type Profile, type RulesMode, type TableData } from '@yacht/engine';
import type { Judged } from './playDominance';
import type { DominanceRunner } from './runner';
import { wilson } from './stats';

export interface DominanceOptions {
  readonly mode: RulesMode;
  readonly profiles: readonly Profile[];
  readonly tables: TableData;
  readonly runSeed: number;
  /** Duels per profile against the Magister. */
  readonly duels: number;
}

export interface Tally {
  readonly key: string;
  readonly holds: number;
  readonly dominated: number;
  /** The 95% interval of the share. */
  readonly low: number;
  readonly high: number;
  /** Mean points lost per dominated hold. */
  readonly lost: number;
}

export async function runDominance(runner: DominanceRunner, o: DominanceOptions): Promise<Tally[]> {
  const all: Judged[] = [];
  for (const profile of o.profiles) {
    if (profile.id === magistr.id) continue;
    const job = { mode: o.mode, profiles: [profile, magistr] as const, tables: o.tables, runSeed: o.runSeed };
    for (const judged of await runner.dominance(job, 0, o.duels)) all.push(...judged);
  }
  const groups = new Map<string, Judged[]>();
  const add = (key: string, j: Judged) => groups.set(key, [...(groups.get(key) ?? []), j]);
  const sign = (l: number) => (l < 0 ? 'λ<0' : l > 0 ? 'λ>0' : 'λ=0');
  for (const j of all) {
    add(`${j.profile}`, j);
    add(`${j.profile} ${sign(j.lambda)}`, j);
    add(`${j.profile} by ${j.by}`, j);
    add(`all by ${j.by}`, j);
    add(`all ${sign(j.lambda)}`, j);
  }
  return [...groups].map(([key, js]) => {
    const dominated = js.filter((j) => j.dominated);
    const { low, high } = wilson(dominated.length, js.length);
    const lost = dominated.length ? dominated.reduce((s, j) => s + j.lost, 0) / dominated.length : 0;
    return { key, holds: js.length, dominated: dominated.length, low, high, lost };
  });
}
