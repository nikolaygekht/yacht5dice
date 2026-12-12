// Controller: duels between two profiles in batches until the win share's 95% half-width is within
// the one asked for, or the cap (GAME-DESIGN §10.3's "≥ 60% of 1-on-1 matches"; D-014's way) — or,
// given a threshold, until the 95% interval lies wholly on one side of it: a pair far from it is
// decided in a few hundred duels, a close one runs on to the half-width.
import type { DuelJob, DuelResult } from './playDuel';
import type { MatchRunner } from './runner';
import { winShare, type WinShare } from './stats';

export interface DuelOptions {
  readonly job: DuelJob;
  readonly batch: number;
  readonly cap: number;
  /** A share. */
  readonly halfWidth: number;
  /** A share the verdict is about; the run stops once the interval clears it. */
  readonly threshold?: number;
}

export interface DuelRun {
  readonly result: WinShare;
  readonly precise: boolean;
}

export async function runDuels(runner: Pick<MatchRunner, 'duels'>, o: DuelOptions, progress?: (duels: number, halfWidth: number) => void): Promise<DuelRun> {
  const played: DuelResult[] = [];
  let result: WinShare;
  do {
    const from = played.length;
    played.push(...(await runner.duels(o.job, from, Math.min(from + o.batch, o.cap))));
    result = winShare(played);
    progress?.(played.length, result.halfWidth);
  } while (result.halfWidth > o.halfWidth && played.length < o.cap && !clears(result, o.threshold));
  return { result, precise: result.halfWidth <= o.halfWidth };
}

/** The 95% interval lies wholly above or below the threshold. */
const clears = (r: WinShare, threshold: number | undefined) => threshold !== undefined && Math.abs(r.share - threshold) > r.halfWidth;
