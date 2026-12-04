// Boundary: R2's measurement (BUILD-PLAN §6, step 011) — development only, never built. The worst
// case of GAME-DESIGN §8.10's budget: the Magister's horizon-2 Color decision with two rolls left,
// at positions from played matches, made in the bot's Web Worker. Judged on the 95th percentile
// without assuming a distribution: the slowest of 59 lies above it with probability 1 − 0.95⁵⁹ ≥ 95%,
// so if the slowest of 59 is within budget, so is the 95th percentile, at 95% confidence (PLAN.md).
// Warm: 59 decisions in one worker after one to warm it. Cold: 59 new workers, each timed from its
// construction to its first decision. In the page: the warm run on the page's own thread, without
// the worker — to tell a slow worker from slow code on the device.
import {
  Bot,
  BotTurnController,
  Match,
  TurnController,
  colorRules,
  colorTables,
  encodeRequest,
  freeGame,
  magistr,
  moodSeed,
  moodStream,
  tablesFromData,
  tema,
  type BotRequest,
  type Decision,
  type TurnPosition,
} from '@yacht/engine';
import type { Decider } from '../bot/Decider';
import { LocalDecider } from '../bot/LocalDecider';
import { phases } from './phases';
import { WorkerDecider } from '../bot/WorkerDecider';

const N = 59; // 0.95^59 ≤ 0.05
const BUDGET_MS = 100;

/** A turn of the event loop, for the page to paint. */
const paint = () => new Promise((resolve) => setTimeout(resolve, 30));

/**
 * The Magister's requests after the first roll of each of his turns, from Color matches against
 * Timmy — played here, on the page's thread; the page paints between matches.
 */
async function positions(count: number, progress: (text: string) => void): Promise<BotRequest[]> {
  const tables = tablesFromData(colorRules, colorTables);
  const found: BotRequest[] = [];
  for (let seed = 1; found.length < count; seed++) {
    progress(`Collecting positions: ${found.length} of ${count}…`);
    await paint();
    const bots = [magistr, tema].map((p, seat) => new Bot(p, colorRules, tables, moodStream(seed, seat)));
    const match = new Match({ rules: colorRules, mode: freeGame, lineUp: ['bot', 'bot'], seed });
    const controller = new BotTurnController(match, new TurnController(match));
    while (!match.isOver) {
      const seat = (match.current as TurnPosition).seat;
      const q = controller.question();
      if (seat === 0 && q && q.view.rollsUsed === 1) found.push(encodeRequest(q, magistr.id, moodSeed(seed, 0)));
      controller.step(bots[seat] as Bot);
    }
  }
  return found.slice(0, count);
}

const failing: Decider = {
  decide(): Promise<Decision> {
    return Promise.reject(new Error('the worker failed: this run measures nothing'));
  },
};

const newWorker = () => new Worker(new URL('../bot/bot.worker.ts', import.meta.url), { type: 'module' });

/** In one worker — or, `inPage`, on the page's own thread — after one decision to warm it. */
async function warm(requests: readonly BotRequest[], progress: (text: string) => void, inPage = false): Promise<number[]> {
  const worker = inPage ? null : newWorker();
  const decider = worker ? new WorkerDecider(worker, failing) : new LocalDecider();
  const name = inPage ? 'In the page' : 'Warm';
  await decider.decide(requests[0] as BotRequest);
  const times: number[] = [];
  for (const request of requests.slice(1)) {
    const t0 = performance.now();
    await decider.decide(request);
    times.push(performance.now() - t0);
    progress(`${name}: ${times.length} of ${requests.length - 1}, the last ${ms(times[times.length - 1] as number)}`);
    if (inPage) await paint();
  }
  worker?.terminate();
  return times;
}

async function cold(requests: readonly BotRequest[], progress: (text: string) => void): Promise<number[]> {
  const times: number[] = [];
  for (const request of requests) {
    progress(`Cold: ${times.length} of ${requests.length}${times.length ? `, the last ${ms(times[times.length - 1] as number)}` : ''} — starting a worker…`);
    const t0 = performance.now();
    const worker = newWorker();
    await new WorkerDecider(worker, failing).decide(request);
    times.push(performance.now() - t0);
    worker.terminate();
  }
  return times;
}

interface Summary {
  readonly n: number;
  readonly median: number;
  readonly slowest: number;
  readonly over: number;
}

function summary(times: readonly number[]): Summary {
  const sorted = [...times].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  const median = sorted.length % 2 ? (sorted[mid] as number) : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
  return { n: sorted.length, median, slowest: sorted[sorted.length - 1] as number, over: sorted.filter((t) => t > BUDGET_MS).length };
}

const ms = (t: number) => `${t.toFixed(1)} ms`;
const verdict = (s: Summary) =>
  s.slowest <= BUDGET_MS
    ? `95th percentile ≤ ${BUDGET_MS} ms at 95% confidence`
    : `${s.over} of ${s.n} over ${BUDGET_MS} ms: the 95th percentile is not shown within budget`;
const report = (name: string, s: Summary) => `${name}: n ${s.n}, median ${ms(s.median)}, slowest ${ms(s.slowest)} — ${verdict(s)}`;

const out = document.getElementById('out') as HTMLElement;
const button = document.getElementById('run') as HTMLButtonElement;
const phasesButton = document.getElementById('phases') as HTMLButtonElement;
out.textContent = 'Press Measure. Keep the page in front; the run takes a minute or two.';

button.addEventListener('click', () => {
  button.disabled = true;
  void (async () => {
    try {
      const progress = (text: string) => (out.textContent = text);
      const requests = await positions(N + 1, progress);
      const w = summary(await warm(requests, progress));
      const p = summary(await warm(requests, progress, true));
      const c = summary(await cold(requests.slice(1), progress));
      const result = { userAgent: navigator.userAgent, cores: navigator.hardwareConcurrency, warm: w, inPage: p, cold: c };
      (globalThis as { benchResult?: unknown }).benchResult = result;
      out.textContent = [report('Warm', w), report('In the page', p), report('Cold', c), '', `${result.userAgent}`, `cores: ${result.cores}`].join('\n');
    } catch (e) {
      out.textContent = `Failed: ${e instanceof Error ? e.message : String(e)}`;
    } finally {
      button.disabled = false;
    }
  })();
});

phasesButton.addEventListener('click', () => {
  phasesButton.disabled = true;
  void (async () => {
    try {
      const requests = await positions(N, (text) => (out.textContent = text));
      out.textContent = 'Timing the parts…';
      const result = await phases(requests, paint);
      (globalThis as { phasesResult?: unknown }).phasesResult = result;
      out.textContent = [...result.map((p) => `${p.name}: ${ms(p.median)}`), '', navigator.userAgent].join('\n');
    } catch (e) {
      out.textContent = `Failed: ${e instanceof Error ? e.message : String(e)}`;
    } finally {
      phasesButton.disabled = false;
    }
  })();
});
