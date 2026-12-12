// Boundary: matches spread over worker threads. A range of match indexes is cut into small chunks,
// each handed to the next free worker; the results are put back in index order before they are
// returned, so the run adds them exactly as the in-process runner would. Workers run `worker.ts`
// under tsx (DECISIONS.md D-015).
import { Worker } from 'node:worker_threads';
import type { Judged } from './playDominance';
import type { DuelJob, DuelResult } from './playDuel';
import type { Job, MatchResult } from './playMatch';
import type { DominanceRunner, MatchRunner } from './runner';

/** What a worker is asked: solo matches or duels, indexes from…to−1. */
export type Request =
  | { readonly kind: 'matches'; readonly job: Job; readonly from: number; readonly to: number }
  | { readonly kind: 'duels'; readonly job: DuelJob; readonly from: number; readonly to: number }
  | { readonly kind: 'dominance'; readonly job: DuelJob; readonly from: number; readonly to: number };

interface Pending {
  readonly request: Request;
  readonly done: (results: unknown[]) => void;
  readonly fail: (error: Error) => void;
}

/** Chunks this many per worker and range: small enough to balance, large enough to keep messages few. */
const CHUNKS_PER_WORKER = 4;

export class WorkerPoolRunner implements MatchRunner, DominanceRunner {
  readonly size: number;
  readonly #idle: Worker[] = [];
  readonly #queue: Pending[] = [];
  readonly #all: Worker[] = [];

  constructor(size: number) {
    // with none, a run's promise would never settle and Node would exit as if it had succeeded
    if (!Number.isInteger(size) || size < 1) throw new RangeError(`a pool needs at least one worker, not ${size}`);
    this.size = size;
    for (let i = 0; i < size; i++) {
      const worker = new Worker(new URL('./worker.ts', import.meta.url), { execArgv: ['--import', 'tsx'] });
      this.#all.push(worker);
      this.#idle.push(worker);
    }
  }

  run(job: Job, from: number, to: number): Promise<MatchResult[]> {
    return this.#spread(from, to, (a, b) => ({ kind: 'matches', job, from: a, to: b })) as Promise<MatchResult[]>;
  }

  duels(job: DuelJob, from: number, to: number): Promise<DuelResult[]> {
    return this.#spread(from, to, (a, b) => ({ kind: 'duels', job, from: a, to: b })) as Promise<DuelResult[]>;
  }

  dominance(job: DuelJob, from: number, to: number): Promise<Judged[][]> {
    return this.#spread(from, to, (a, b) => ({ kind: 'dominance', job, from: a, to: b })) as Promise<Judged[][]>;
  }

  /** from…to−1 cut into chunks, each to the next free worker; the results back in index order. */
  async #spread(from: number, to: number, request: (from: number, to: number) => Request): Promise<unknown[]> {
    const chunk = Math.max(1, Math.ceil((to - from) / (this.size * CHUNKS_PER_WORKER)));
    const parts: Promise<unknown[]>[] = [];
    for (let start = from; start < to; start += chunk) {
      const r = request(start, Math.min(start + chunk, to));
      parts.push(new Promise((done, fail) => this.#submit({ request: r, done, fail })));
    }
    // the chunks are in index order, and each chunk's results are
    return (await Promise.all(parts)).flat();
  }

  async close(): Promise<void> {
    await Promise.all(this.#all.map((w) => w.terminate()));
  }

  #submit(pending: Pending): void {
    this.#queue.push(pending);
    this.#dispatch();
  }

  #dispatch(): void {
    while (this.#idle.length > 0 && this.#queue.length > 0) {
      const worker = this.#idle.pop() as Worker;
      const pending = this.#queue.shift() as Pending;
      const onMessage = (results: unknown[]) => {
        worker.off('error', onError);
        this.#idle.push(worker);
        pending.done(results);
        this.#dispatch();
      };
      const onError = (error: Error) => {
        worker.off('message', onMessage);
        pending.fail(error);
      };
      worker.once('message', onMessage);
      worker.once('error', onError);
      worker.postMessage(pending.request);
    }
  }
}
