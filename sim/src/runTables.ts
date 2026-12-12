// Controller: compute a mode's tables (GAME-DESIGN §10.1). The Magister plays with the previous
// iteration's tables — the first with the rough starting ones. Within an iteration, batches of
// matches until every often-visited cell is within its target, or the cap; between iterations,
// until they agree within the noise (`settled`), or the most iterations. The rough estimate
// stays the prior of the blend throughout.
import { classicRules, colorRules, magistr, startingTables, type Profile, type RulesMode, type TableData } from '@yacht/engine';
import { estimate, settled, type RunTables } from './estimate';
import type { MatchRunner } from './runner';
import { Tally, type Targets } from './tally';

export interface TableRunOptions {
  readonly mode: RulesMode;
  readonly runSeed: number;
  /** Matches per batch. */
  readonly batch: number;
  /** Most matches per iteration. */
  readonly cap: number;
  readonly targets: Targets;
  /** A cell is "often visited" when at least this share of the matches saw it. */
  readonly share: number;
  /** The weight of the rough estimate in the blend, in observations. */
  readonly k: number;
  /** Settled: at most this share of the often-visited cells moved beyond both the noise and the target. */
  readonly allowed: number;
  readonly maxIterations: number;
}

export interface Iteration {
  readonly matches: number;
  /** The often-visited cells still over their target when the iteration stopped. */
  readonly unmet: readonly string[];
  /** The Magister's mean grand total over the iteration's matches. */
  readonly meanGrand: number;
  /** Whether its tables are within the noise of the previous iteration's. */
  readonly settled: boolean;
}

export interface TableRun {
  readonly data: TableData;
  readonly iterations: readonly Iteration[];
  /** The last iteration reached its targets before the cap. */
  readonly precise: boolean;
}

/** Called after each batch: the iteration (from 1), its matches so far, its cells still over target. */
export type Progress = (iteration: number, matches: number, unmet: number) => void;

const STILL = { temperature: 0, mood: { risk: 0, boxW: 0, bonusW: 0 }, quirks: [] };

/** A profile without randomness in either mode (§10.1): its best play, not its character's — named apart. */
export const calm = (p: Profile): Profile => ({
  ...p,
  id: `${p.id} calm`,
  base: { ...p.base, ...STILL },
  classic: { ...p.classic, ...STILL },
  color: { ...p.color, ...STILL },
});

/** The tables are the Magister's best play. */
const calmMagister = calm(magistr);

export async function runTables(runner: Pick<MatchRunner, 'run'>, o: TableRunOptions, progress?: Progress): Promise<TableRun> {
  const rules = o.mode === 'color' ? colorRules : classicRules;
  const prior = startingTables(rules);
  const iterations: Iteration[] = [];
  let previous: RunTables | null = null;
  for (;;) {
    const tables = previous?.data ?? null;
    const tally = new Tally(rules);
    let grand = 0;
    let unmet: string[];
    do {
      const from = tally.matches;
      const job = { mode: o.mode, profile: calmMagister, tables, runSeed: o.runSeed, observe: true };
      for (const r of await runner.run(job, from, Math.min(from + o.batch, o.cap))) {
        if (!r.observations) throw new Error(`match ${r.index} came back without observations: a table run asks for them`);
        tally.add(r.observations);
        grand += r.grand;
      }
      unmet = tally.unmet(o.targets, o.share);
      progress?.(iterations.length + 1, tally.matches, unmet.length);
    } while (unmet.length > 0 && tally.matches < o.cap);
    // no match: no cell, so none over target — the priors alone would pass for measured tables
    if (tally.matches === 0) throw new Error(`iteration ${iterations.length + 1} played no match (batch ${o.batch}, cap ${o.cap}): no tables from nothing`);

    const current = { data: estimate(rules, tally, prior, o.k), tally };
    const done = previous !== null && settled(previous, current, o.share, o.allowed, o.targets);
    iterations.push({ matches: tally.matches, unmet, meanGrand: grand / tally.matches, settled: done });
    previous = current;
    const { data } = current;
    if (done || iterations.length >= o.maxIterations) return { data, iterations, precise: unmet.length === 0 };
  }
}
