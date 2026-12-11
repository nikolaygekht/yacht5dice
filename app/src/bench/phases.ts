// Boundary: R2's diagnosis (step 011) — development only, never built. Where a horizon-2 Color
// decision spends its time on a device, on the page's thread: each part of the search the bot runs
// (GAME-DESIGN §8.4, §8.9), timed alone at the bench's positions; and three plain loops that say how
// fast the device runs JavaScript at all — integer arithmetic (the JIT), a Map with number keys,
// small objects made and dropped. Reaches into the engine's internals by path: a diagnosis, not the
// app — nothing here is the engine's public surface.
import { decodeRequest, magistr, resolve, tablesFromData, colorRules, colorTables, type BotRequest } from '@yacht/engine';
import { spaceFor } from '../../../engine/src/bot/diceSpace';
import { holdOptions, reachedValues } from '../../../engine/src/bot/expectation';
import { targetBoxes } from '../../../engine/src/bot/explain';
import { scoreNow } from '../../../engine/src/bot/scoreNow';
import { boxValue, type ValueContext } from '../../../engine/src/bot/value';

export interface Phase {
  readonly name: string;
  /** Milliseconds, the median over the positions (or over the runs, for the loops). */
  readonly median: number;
}

const median = (times: number[]): number => {
  const sorted = [...times].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? (sorted[mid] as number) : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
};

const timed = (run: () => unknown): number => {
  const t0 = performance.now();
  run();
  return performance.now() - t0;
};

/** Sinks the loops' results, so no engine can drop them as dead code. */
let sink = 0;

/** The search's parts at each position, then the loops — `pause` between runs lets the page paint. */
export async function phases(requests: readonly BotRequest[], pause: () => Promise<unknown>): Promise<Phase[]> {
  const space = spaceFor('color');
  const tables = tablesFromData(colorRules, colorTables);
  const params = resolve(magistr, colorRules);
  const parts: Record<string, number[]> = { scoreNow: [], 'E_1 (one roll left)': [], 'E_2 (two rolls left)': [], targetBoxes: [] };
  for (const request of requests) {
    const { view } = decodeRequest(request);
    const ctx: ValueContext = { card: view.card, turnsLeft: view.turnsLeft, params, tables };
    let e0: Float64Array = new Float64Array(0);
    let best: Parameters<typeof targetBoxes>[3] = [];
    parts.scoreNow?.push(timed(() => ({ e0, best } = scoreNow(space, view.card, colorRules, (box, roll) => boxValue(box, roll, ctx)))));
    parts['E_1 (one roll left)']?.push(timed(() => holdOptions(space, view.dice, reachedValues(space, 1, e0, 0), e0)));
    parts['E_2 (two rolls left)']?.push(timed(() => holdOptions(space, view.dice, reachedValues(space, 2, e0, 0), e0)));
    parts.targetBoxes?.push(timed(() => targetBoxes(space, view.dice, 0, best)));
    await pause();
  }
  const loops: Record<string, () => void> = {
    'loop: 10⁷ integer steps': () => {
      let h = 1;
      for (let i = 0; i < 10_000_000; i++) h = Math.imul(h ^ i, 0x9e3779b1) | 0;
      sink += h;
    },
    'loop: 10⁶ Map set + get': () => {
      const m = new Map<number, number>();
      for (let i = 0; i < 1_000_000; i++) m.set(i % 30_000, (m.get(i % 30_000) ?? 0) + i);
      sink += m.size;
    },
    'loop: 10⁶ small objects': () => {
      let best = { v: 0 };
      for (let i = 0; i < 1_000_000; i++) {
        const o = { v: i & 1023 };
        if (o.v > best.v) best = o;
      }
      sink += best.v;
    },
  };
  const result: Phase[] = Object.entries(parts).map(([name, times]) => ({ name, median: median(times) }));
  for (const [name, run] of Object.entries(loops)) {
    const times: number[] = [];
    for (let i = 0; i < 9; i++) { // an odd count: a median a GC pause or two does not move
      times.push(timed(run));
      await pause();
    }
    result.push({ name, median: median(times) });
  }
  if (sink === 0.5) result.push({ name: 'sink', median: sink }); // never: keeps sink read
  return result;
}
