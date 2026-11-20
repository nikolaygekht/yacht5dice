// Boundary: where matches are played. A runner plays match indexes from…to−1 of a job and returns
// their results in index order — the order the run adds them in, so the tables do not depend on
// which thread played what. InProcessRunner plays them here, one after another; the worker pool
// (WorkerPoolRunner) spreads them over threads.
import { playDuel, type DuelJob, type DuelResult } from './playDuel';
import { playMatch, type Job, type MatchResult } from './playMatch';

export interface MatchRunner {
  run(job: Job, from: number, to: number): Promise<MatchResult[]>;
  /** Duels from…to−1 of a duel job, in index order. */
  duels(job: DuelJob, from: number, to: number): Promise<DuelResult[]>;
}

export class InProcessRunner implements MatchRunner {
  readonly #now: () => number;

  constructor(now: () => number = () => performance.now()) {
    this.#now = now;
  }

  run(job: Job, from: number, to: number): Promise<MatchResult[]> {
    const results: MatchResult[] = [];
    for (let i = from; i < to; i++) results.push(playMatch(job, i, this.#now));
    return Promise.resolve(results);
  }

  duels(job: DuelJob, from: number, to: number): Promise<DuelResult[]> {
    const results: DuelResult[] = [];
    for (let i = from; i < to; i++) results.push(playDuel(job, i));
    return Promise.resolve(results);
  }
}
