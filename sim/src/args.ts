// Entity (rule): the simulator's command line, parsed once where it enters. Four commands with
// GAME-DESIGN §10.1–10.2 and §12's defaults; flags override them. Anything else is refused with what
// was wrong.
//   tables <mode>   the measured tables (§10.1)
//   report <mode>   each profile's play (§10.2): until the mean is within ±2 points — a first look
//                   before calibration; §10.3's levels are 10 and more points apart
//   combos          §12's chance to make a box in a turn, 200,000 turns each
//   effect <mode>   the Magister reading the standings against himself not reading them (D-016), in
//                   duels until the win share is within ±1% — the effect is expected to be a few
//                   points of share, so ±1% tells it from none
//   check <mode>    §10.3's verdicts (D-020): solo to ±2 points (the tiers are ≈ 20 apart); each
//                   duel until its interval clears 60% (or 50%), or to ±1% — a pair at 61% is told
//                   from one at 59%; the Magister's cost of randomness until it clears 3 points, or to
//                   ±0.5
//   dominance <mode> how often the bots choose a dominated hold (step 013): 500 duels per profile
//                   against the Magister (--cap) — some 3,000 holds judged per profile, so none of
//                   them bounds the rate below about 0.13% (Wilson, 95%), and a rate of 1% is told
//                   from none
// Report head-to-heads: duels until ±2% — enough to tell §10.3's 60% from 56% or 64%.
import type { RulesMode } from '@yacht/engine';
import type { CheckOptions } from './runCheck';
import type { TableRunOptions } from './runTables';

export interface TablesCommand {
  readonly command: 'tables';
  readonly mode: RulesMode;
  /** Worker threads; null — every core but two. */
  readonly workers: number | null;
  readonly options: TableRunOptions;
}

export interface ReportCommand {
  readonly command: 'report';
  readonly mode: RulesMode;
  readonly workers: number | null;
  readonly runSeed: number;
  readonly batch: number;
  readonly cap: number;
  /** Points. */
  readonly halfWidth: number;
  readonly duels: { readonly batch: number; readonly cap: number; readonly halfWidth: number };
}

export interface EffectCommand {
  readonly command: 'effect';
  readonly mode: RulesMode;
  readonly workers: number | null;
  readonly runSeed: number;
  readonly batch: number;
  readonly cap: number;
  /** A share. */
  readonly halfWidth: number;
}

export interface CombosCommand {
  readonly command: 'combos';
  readonly seed: number;
  readonly turns: number;
}

export interface CheckCommand {
  readonly command: 'check';
  readonly mode: RulesMode;
  readonly workers: number | null;
  /** The profiles are the roster's. */
  readonly options: Omit<CheckOptions, 'profiles'>;
}

export interface DominanceCommand {
  readonly command: 'dominance';
  readonly mode: RulesMode;
  readonly workers: number | null;
  readonly runSeed: number;
  /** Duels per profile against the Magister. */
  readonly duels: number;
}

export type Command = TablesCommand | ReportCommand | EffectCommand | CheckCommand | DominanceCommand | CombosCommand;

const MODES: ReadonlySet<string> = new Set<RulesMode>(['classic', 'color']);
const FLAGS = ['--seed', '--batch', '--cap', '--workers', '--turns'] as const;
type Flag = (typeof FLAGS)[number];
/** The least each flag takes: a seed may be 0; a run plays at least one match a batch on at least one
 * worker, and at least two in all — one observation has no variance, so no half-width. */
const LEAST: Readonly<Record<Flag, number>> = { '--seed': 0, '--batch': 1, '--cap': 2, '--workers': 1, '--turns': 1 };
const SEED = 2026;

export function parseArgs(argv: readonly string[]): Command {
  const [command, ...rest] = argv;
  if (command === 'combos') {
    const flags = flagsOf(rest);
    return { command, seed: flags.get('--seed') ?? SEED, turns: flags.get('--turns') ?? 200_000 };
  }
  if (command !== 'tables' && command !== 'report' && command !== 'effect' && command !== 'check' && command !== 'dominance') {
    throw new Error(`a command is needed: tables <mode>, report <mode>, effect <mode>, check <mode>, dominance <mode> or combos — not "${command ?? ''}"`);
  }
  const [mode, ...more] = rest;
  if (mode === undefined || !MODES.has(mode)) throw new Error(`a mode is needed: classic or color — not "${mode ?? ''}"`);
  const m = mode as RulesMode;
  const flags = flagsOf(more);
  const workers = flags.get('--workers') ?? null;
  const runSeed = flags.get('--seed') ?? SEED;
  if (command === 'report') {
    return {
      command,
      mode: m,
      workers,
      runSeed,
      batch: flags.get('--batch') ?? 1000,
      cap: flags.get('--cap') ?? 20_000,
      halfWidth: 2,
      duels: { batch: 500, cap: 20_000, halfWidth: 0.02 },
    };
  }
  if (command === 'check') {
    return {
      command,
      mode: m,
      workers,
      options: {
        mode: m,
        runSeed,
        solo: { batch: 1000, cap: 20_000, halfWidth: 2 },
        duels: { batch: 500, cap: 50_000, halfWidth: 0.01 },
        cost: { batch: 1000, cap: 50_000, halfWidth: 0.5, limit: 3 },
        budgetMs: 100,
      },
    };
  }
  if (command === 'dominance') {
    return { command, mode: m, workers, runSeed, duels: flags.get('--cap') ?? 500 };
  }
  if (command === 'effect') {
    return { command, mode: m, workers, runSeed, batch: flags.get('--batch') ?? 1000, cap: flags.get('--cap') ?? 50_000, halfWidth: 0.01 };
  }
  return {
    command,
    mode: m,
    workers,
    options: {
      mode: m,
      runSeed,
      batch: flags.get('--batch') ?? 2000,
      cap: flags.get('--cap') ?? 50_000,
      targets: { reserve: 1, upper: 0.05 },
      share: 0.2,
      k: 20,
      allowed: 0.05,
      maxIterations: 5,
    },
  };
}

function flagsOf(rest: readonly string[]): Map<Flag, number> {
  const flags = new Map<Flag, number>();
  for (let i = 0; i < rest.length; i += 2) {
    const flag = rest[i] as string;
    if (!FLAGS.includes(flag as Flag)) throw new Error(`unknown flag ${flag}; flags: ${FLAGS.join(', ')}`);
    const value = Number(rest[i + 1]);
    const least = LEAST[flag as Flag];
    if (!Number.isInteger(value) || value < least) throw new Error(`${flag} takes a whole number from ${least}`);
    flags.set(flag as Flag, value);
  }
  return flags;
}
