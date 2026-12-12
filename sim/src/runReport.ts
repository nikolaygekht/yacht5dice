// Controller: report each profile's play (GAME-DESIGN §10.2) with the measured tables — solo matches
// in batches until the mean's 95% half-width is within the one asked for, or the cap; then each
// profile against the one before it in real duels (D-016), until the win share is as precise.
import { classicTables, colorTables, type Profile, type RulesMode } from '@yacht/engine';
import { rulesOf, type MatchResult } from './playMatch';
import type { MatchRunner } from './runner';
import { runDuels } from './runDuels';
import { profileStats, type ProfileStats } from './stats';

export interface ReportOptions {
  readonly mode: RulesMode;
  readonly runSeed: number;
  /** In the order the head-to-heads pair them: each against the one before. */
  readonly profiles: readonly Profile[];
  readonly batch: number;
  readonly cap: number;
  /** Points: the mean's 95% half-width to reach. */
  readonly halfWidth: number;
  /** The head-to-head duels: batch, cap, and the win share's half-width to reach. */
  readonly duels: { readonly batch: number; readonly cap: number; readonly halfWidth: number };
}

export interface ProfileReport {
  readonly id: string;
  readonly stats: ProfileStats;
  readonly precise: boolean;
}

export interface Report {
  readonly profiles: readonly ProfileReport[];
  /** `share`: how often pair[0] beats pair[1] in duels, a tie half, ± `halfWidth` at 95%. */
  readonly headToHead: readonly { readonly pair: readonly [string, string]; readonly share: number; readonly halfWidth: number; readonly duels: number }[];
}

/** Called after each batch: the profile, its matches so far, the mean's half-width now. */
export type ReportProgress = (id: string, matches: number, halfWidth: number) => void;

/** One profile's solo matches, in batches until its mean is within `halfWidth`, or the cap. */
export async function solo(
  runner: Pick<MatchRunner, 'run'>,
  o: Pick<ReportOptions, 'mode' | 'runSeed' | 'batch' | 'cap' | 'halfWidth'> & { readonly profile: Profile },
  progress?: ReportProgress,
): Promise<{ readonly report: ProfileReport; readonly results: readonly MatchResult[] }> {
  const rules = rulesOf(o.mode);
  const tables = o.mode === 'color' ? colorTables : classicTables;
  const results: MatchResult[] = [];
  let stats: ProfileStats;
  do {
    const from = results.length;
    results.push(...(await runner.run({ mode: o.mode, profile: o.profile, tables, runSeed: o.runSeed, observe: false }, from, Math.min(from + o.batch, o.cap))));
    stats = profileStats(rules, results);
    progress?.(o.profile.id, results.length, stats.halfWidth);
  } while (stats.halfWidth > o.halfWidth && results.length < o.cap);
  return { report: { id: o.profile.id, stats, precise: stats.halfWidth <= o.halfWidth }, results };
}

export async function runReport(runner: MatchRunner, o: ReportOptions, progress?: ReportProgress): Promise<Report> {
  const tables = o.mode === 'color' ? colorTables : classicTables;
  const profiles: ProfileReport[] = [];
  for (const profile of o.profiles) profiles.push((await solo(runner, { ...o, profile }, progress)).report);
  const headToHead: Report['headToHead'][number][] = [];
  for (let i = 1; i < o.profiles.length; i++) {
    const [a, b] = [o.profiles[i] as Profile, o.profiles[i - 1] as Profile];
    const { result } = await runDuels(runner, { ...o.duels, job: { mode: o.mode, profiles: [a, b], tables, runSeed: o.runSeed } });
    headToHead.push({ pair: [a.id, b.id], share: result.share, halfWidth: result.halfWidth, duels: result.duels });
  }
  return { profiles, headToHead };
}
