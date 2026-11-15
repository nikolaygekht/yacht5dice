// Boundary: one worker thread of the pool — plays the matches it is asked for and posts their results.
import { parentPort } from 'node:worker_threads';
import { playMatch, type Job, type MatchResult } from './playMatch';

parentPort?.on('message', ({ job, from, to }: { job: Job; from: number; to: number }) => {
  const results: MatchResult[] = [];
  for (let i = from; i < to; i++) results.push(playMatch(job, i, () => performance.now()));
  parentPort?.postMessage(results);
});
