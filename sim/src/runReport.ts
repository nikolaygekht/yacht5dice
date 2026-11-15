// Controller: report each profile's play (GAME-DESIGN §10.2) with the measured tables — solo matches
// in batches until the mean's 95% half-width is within the one asked for, or the cap; then each
// profile against the one before it, on the same seeds (until 007 the bot sees no opponent, so a
// 1-on-1 match is two solo matches compared).
import { classicTables, colorTables, type Profile, type RulesMode } from '@yacht/engine';
import { rulesOf, type MatchResult } from './playMatch';
import type { MatchRunner } from './runner';
import { headToHead, profileStats, type ProfileStats } from './stats';

export interface ReportOptions {
  readonly mode: RulesMode;
  readonly runSeed: number;
  /** In the order the head-to-heads pair them: each against the one before. */
  readonly profiles: readonly Profile[];
  readonly batch: number;
  readonly cap: number;
  /** Points: the mean's 95% half-width to reach. */
  readonly halfWidth: number;
}

export interface ProfileReport {
  readonly id: string;
  readonly stats: ProfileStats;
  readonly precise: boolean;
}

export interface Report {
  readonly profiles: readonly ProfileReport[];
  /** `share`: how often pair[0] beats pair[1], a tie half. */
  readonly headToHead: readonly { readonly pair: readonly [string, string]; readonly share: number }[];
}

/** Called after each batch: the profile, its matches so far, the mean's half-width now. */
export type ReportProgress = (id: string, matches: number, halfWidth: number) => void;

export async function runReport(runner: MatchRunner, o: ReportOptions, progress?: ReportProgress): Promise<Report> {
  const rules = rulesOf(o.mode);
  const tables = o.mode === 'color' ? colorTables : classicTables;
  const played: MatchResult[][] = [];
  const profiles: ProfileReport[] = [];
  for (const profile of o.profiles) {
    const results: MatchResult[] = [];
    let stats: ProfileStats;
    do {
      const from = results.length;
      results.push(...(await runner.run({ mode: o.mode, profile, tables, runSeed: o.runSeed }, from, Math.min(from + o.batch, o.cap))));
      stats = profileStats(rules, results);
      progress?.(profile.id, results.length, stats.halfWidth);
    } while (stats.halfWidth > o.halfWidth && results.length < o.cap);
    played.push(results);
    profiles.push({ id: profile.id, stats, precise: stats.halfWidth <= o.halfWidth });
  }
  const headToHeads = o.profiles.slice(1).map((p, i) => ({
    pair: [p.id, (o.profiles[i] as Profile).id] as const,
    share: headToHead(played[i + 1] as MatchResult[], played[i] as MatchResult[]),
  }));
  return { profiles, headToHead: headToHeads };
}
