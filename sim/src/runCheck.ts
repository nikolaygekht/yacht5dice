// Controller: GAME-DESIGN §10.3 for a mode, as verdicts (D-020) — each profile solo; every strong
// bot against every basic one (≥ 60%); the top against every strong one (beyond the noise); the
// top's cost of randomness, paired against his calm self on the same seeds (≤ 3 points); the styles
// in each character's home mode; decision time against §8.10's budget. Each measurement runs until
// its verdict is clear or it is as precise as asked — not a fixed count.
import { classicTables, colorTables, type Profile, type RulesMode, type Tier } from '@yacht/engine';
import type { MatchResult } from './playMatch';
import type { MatchRunner } from './runner';
import { runDuels } from './runDuels';
import { solo, type ProfileReport, type ReportProgress } from './runReport';
import { calm } from './runTables';
import { paired, type Paired, type ProfileStats } from './stats';

export interface CheckOptions {
  readonly mode: RulesMode;
  readonly runSeed: number;
  readonly profiles: readonly Profile[];
  /** Solo: batch, cap, the mean's half-width in points. */
  readonly solo: { readonly batch: number; readonly cap: number; readonly halfWidth: number };
  /** Duels: batch, cap, and the share's half-width a close pair runs to. */
  readonly duels: { readonly batch: number; readonly cap: number; readonly halfWidth: number };
  /** The top's cost of randomness: batch, cap, the half-width a close one runs to, the limit — points. */
  readonly cost: { readonly batch: number; readonly cap: number; readonly halfWidth: number; readonly limit: number };
  /** §8.10: a decision's p95, in milliseconds. */
  readonly budgetMs: number;
}

export interface Verdict {
  readonly criterion: string;
  readonly measured: string;
  readonly pass: boolean;
}

export interface Check {
  readonly profiles: readonly ProfileReport[];
  readonly verdicts: readonly Verdict[];
  /** Every match the check played — each through the controllers, so each one legal. */
  readonly matches: number;
}

const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
const grandsOf = (results: readonly MatchResult[]) => results.map((r) => r.grand);

/** A style (§10.3, D-021): in its home mode, this character has the most of something — but the tiers or profiles in `except`. */
interface Style {
  readonly id: string;
  readonly mode: RulesMode;
  readonly what: string;
  readonly of: (s: ProfileStats) => number;
  readonly show: (x: number) => string;
  readonly except: readonly string[]; // tiers or profile ids
}

const STYLES: readonly Style[] = [
  { id: 'zina', mode: 'classic', what: 'the upper bonus most often', of: (s) => s.upperBonus, show: pct, except: ['top'] },
  { id: 'lekha', mode: 'color', what: 'the most Yachts', of: (s) => s.yachtsPerMatch, show: (x) => x.toFixed(3), except: [] },
  // Timmy's zeros come from not knowing better, not from chasing
  { id: 'lekha', mode: 'color', what: 'the most zeros', of: (s) => s.zeroShare, show: pct, except: ['tema'] },
  // σ grows with the mean: the spread is judged against it
  { id: 'lekha', mode: 'color', what: 'the largest σ / mean', of: (s) => s.sigma / s.mean, show: (x) => x.toFixed(3), except: [] },
];

export async function runCheck(runner: MatchRunner, o: CheckOptions, progress?: (line: string) => void): Promise<Check> {
  const tables = o.mode === 'color' ? colorTables : classicTables;
  const tier = (p: Profile) => p.tier[o.mode];
  const verdicts: Verdict[] = [];
  let matches = 0;

  const reports: ProfileReport[] = [];
  /** The top's grand totals, match by match, for the paired comparison below — no one else's is kept. */
  const tops = new Map<string, readonly number[]>();
  const told: ReportProgress = (id, n, h) => progress?.(`${id}: ${n} matches, mean ± ${h.toFixed(1)}`);
  for (const profile of o.profiles) {
    const r = await solo(runner, { mode: o.mode, runSeed: o.runSeed, profile, ...o.solo }, told);
    reports.push(r.report);
    if (tier(profile) === 'top') tops.set(profile.id, r.results.map((m) => m.grand));
    matches += r.results.length;
  }
  const stats = (p: Profile) => (reports.find((r) => r.id === p.id) as ProfileReport).stats;

  // the tiers: a pair runs until its interval clears the threshold, or to the half-width
  const duel = async (a: Profile, b: Profile, threshold: number, strict: boolean) => {
    const { result: r } = await runDuels(runner, { ...o.duels, threshold, job: { mode: o.mode, profiles: [a, b], tables, runSeed: o.runSeed } });
    matches += r.duels;
    const measured = `${pct(r.share)} ± ${pct(r.halfWidth)} over ${r.duels} duels`;
    progress?.(`${a.id} beats ${b.id} in ${measured}`);
    // strict: the whole interval beyond the threshold; else the estimate at it or beyond
    const pass = strict ? r.share - r.halfWidth > threshold : r.share >= threshold;
    verdicts.push({ criterion: `${a.id} beats ${b.id} ${strict ? 'beyond the noise' : 'in ≥ 60%'}`, measured, pass });
  };
  const inTier = (t: Tier) => o.profiles.filter((p) => tier(p) === t);
  for (const strong of inTier('strong')) for (const basic of inTier('basic')) await duel(strong, basic, 0.6, false);
  for (const top of inTier('top')) for (const strong of inTier('strong')) await duel(top, strong, 0.5, true);

  // the top's cost of randomness: his calm self on the same seeds, match by match
  for (const top of inTier('top')) {
    const character = [...(tops.get(top.id) ?? [])];
    const still: number[] = [];
    const job = { mode: o.mode, profile: calm(top), tables, runSeed: o.runSeed, observe: false };
    let d: Paired;
    for (;;) {
      if (still.length === character.length) {
        const from = character.length;
        const to = Math.min(from + o.cost.batch, o.cost.cap);
        character.push(...grandsOf(await runner.run({ ...job, profile: top }, from, to)));
      }
      still.push(...grandsOf(await runner.run(job, still.length, character.length)));
      d = paired(still, character);
      progress?.(`${top.id}'s randomness costs ${d.mean.toFixed(1)} ± ${d.halfWidth.toFixed(1)} over ${d.n} matches`);
      const clear = Math.abs(d.mean - o.cost.limit) > d.halfWidth;
      if (clear || d.halfWidth <= o.cost.halfWidth || d.n >= o.cost.cap) break;
    }
    matches += d.n + d.n - (tops.get(top.id)?.length ?? 0);
    verdicts.push({
      criterion: `${top.id} loses ≤ ${o.cost.limit} points to randomness`,
      measured: `${d.mean.toFixed(1)} ± ${d.halfWidth.toFixed(1)} over ${d.n} paired matches`,
      pass: d.mean <= o.cost.limit,
    });
  }

  // the styles, at home
  for (const style of STYLES.filter((s) => s.mode === o.mode)) {
    const own = o.profiles.find((p) => p.id === style.id);
    if (!own) continue;
    const others = o.profiles.filter((p) => p !== own && !style.except.includes(tier(p)) && !style.except.includes(p.id));
    const best = others.reduce<Profile | null>((b, p) => (b === null || style.of(stats(p)) > style.of(stats(b)) ? p : b), null);
    const mine = style.of(stats(own));
    const theirs = best ? style.of(stats(best)) : Number.NEGATIVE_INFINITY;
    verdicts.push({
      criterion: `${style.id} has ${style.what}${style.except.length > 0 ? ` but the ${style.except.join(', ')}` : ''}`,
      measured: `${style.show(mine)}; next ${best ? `${best.id} ${style.show(theirs)}` : 'none'}`,
      pass: mine > theirs,
    });
  }

  // decision time
  const slowest = reports.reduce((a, b) => (b.stats.decisionP95 > a.stats.decisionP95 ? b : a), reports[0] as (typeof reports)[number]);
  verdicts.push({
    criterion: `decision p95 ≤ ${o.budgetMs} ms`,
    measured: `slowest ${slowest.id} ${slowest.stats.decisionP95.toFixed(1)} ms`,
    pass: slowest.stats.decisionP95 <= o.budgetMs,
  });

  return { profiles: reports, verdicts, matches };
}
