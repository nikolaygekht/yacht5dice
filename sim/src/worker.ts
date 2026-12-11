// Boundary: one worker thread of the pool — plays the matches or duels it is asked for and posts the results.
import { parentPort } from 'node:worker_threads';
import { playDominance } from './playDominance';
import { playDuel } from './playDuel';
import { playMatch } from './playMatch';
import type { Request } from './pool';

parentPort?.on('message', (r: Request) => {
  const results: unknown[] = [];
  for (let i = r.from; i < r.to; i++) {
    results.push(r.kind === 'duels' ? playDuel(r.job, i) : r.kind === 'dominance' ? playDominance(r.job, i) : playMatch(r.job, i, () => performance.now()));
  }
  parentPort?.postMessage(results);
});
