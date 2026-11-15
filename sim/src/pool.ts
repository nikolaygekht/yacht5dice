// Boundary: matches spread over worker threads. A range of match indexes is cut into small chunks,
// each handed to the next free worker; the results are put back in index order before they are
// returned, so the run adds them exactly as the in-process runner would. Workers run `worker.ts`
// under tsx (DECISIONS.md D-015).
import { Worker } from 'node:worker_threads';
import type { Job, MatchResult } from './playMatch';
import type { MatchRunner } from './runner';

interface Request {
  readonly job: Job;
  readonly from: number;
  readonly to: number;
}

interface Pending {
  readonly request: Request;
  readonly done: (results: MatchResult[]) => void;
  readonly fail: (error: Error) => void;
}

/** Chunks this many per worker and range: small enough to balance, large enough to keep messages few. */
const CHUNKS_PER_WORKER = 4;

export class WorkerPoolRunner implements MatchRunner {
  readonly size: number;
  readonly #idle: Worker[] = [];
  readonly #queue: Pending[] = [];
  readonly #all: Worker[] = [];

  constructor(size: number) {
    this.size = size;
    for (let i = 0; i < size; i++) {
      const worker = new Worker(new URL('./worker.ts', import.meta.url), { execArgv: ['--import', 'tsx'] });
      this.#all.push(worker);
      this.#idle.push(worker);
    }
  }

  async run(job: Job, from: number, to: number): Promise<MatchResult[]> {
    const chunk = Math.max(1, Math.ceil((to - from) / (this.size * CHUNKS_PER_WORKER)));
    const parts: Promise<MatchResult[]>[] = [];
    for (let start = from; start < to; start += chunk) {
      const request = { job, from: start, to: Math.min(start + chunk, to) };
      parts.push(new Promise((done, fail) => this.#submit({ request, done, fail })));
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
      const onMessage = (results: MatchResult[]) => {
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
