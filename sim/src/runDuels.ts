// Controller: duels between two profiles in batches until the win share's 95% half-width is within
// the one asked for, or the cap (GAME-DESIGN §10.3's "≥ 60% of 1-on-1 matches"; D-014's way).
import type { DuelJob, DuelResult } from './playDuel';
import type { MatchRunner } from './runner';
import { winShare, type WinShare } from './stats';

export interface DuelOptions {
  readonly job: DuelJob;
  readonly batch: number;
  readonly cap: number;
  /** A share. */
  readonly halfWidth: number;
}

export interface DuelRun {
  readonly result: WinShare;
  readonly precise: boolean;
}

export async function runDuels(runner: MatchRunner, o: DuelOptions, progress?: (duels: number, halfWidth: number) => void): Promise<DuelRun> {
  const played: DuelResult[] = [];
  let result: WinShare;
  do {
    const from = played.length;
    played.push(...(await runner.duels(o.job, from, Math.min(from + o.batch, o.cap))));
    result = winShare(played);
    progress?.(played.length, result.halfWidth);
  } while (result.halfWidth > o.halfWidth && played.length < o.cap);
  return { result, precise: result.halfWidth <= o.halfWidth };
}
