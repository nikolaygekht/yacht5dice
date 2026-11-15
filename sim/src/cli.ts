// Boundary: the simulator's command line — `npm run sim -- <tables|report> <classic|color> [flags]`
// or `npm run sim -- combos [flags]`. Reads the arguments, owns the clock, the worker threads, the
// console and the files; everything else is the controllers' and the rules'.
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { classicRules, colorRules, roster } from '@yacht/engine';
import { parseArgs, type ReportCommand, type TablesCommand } from './args';
import { makeChance } from './combos';
import { WorkerPoolRunner } from './pool';
import { runReport } from './runReport';
import { runTables } from './runTables';
import { tablesModule } from './tablesModule';

const started = performance.now();
const elapsed = () => `${((performance.now() - started) / 1000).toFixed(0)} s`;
const percent = (x: number) => `${(100 * x).toFixed(1)}%`;

async function tables(command: TablesCommand, pool: WorkerPoolRunner): Promise<void> {
  const run = await runTables(pool, command.options, (iteration, matches, unmet) => {
    console.log(`  iteration ${iteration}: ${matches} matches, ${unmet} cells over target (${elapsed()})`);
  });
  const file = new URL(`../../engine/src/bot/data/${command.mode}.ts`, import.meta.url);
  writeFileSync(file, tablesModule(command.mode, run, command.options));
  for (const [i, it] of run.iterations.entries()) {
    console.log(`iteration ${i + 1}: mean ${it.meanGrand.toFixed(2)} over ${it.matches}${it.settled ? ', settled' : ''}`);
  }
  console.log(`${run.precise ? 'precise' : 'NOT precise'}; written ${file.pathname}`);
}

async function report(command: ReportCommand, pool: WorkerPoolRunner): Promise<void> {
  const r = await runReport(pool, { ...command, profiles: roster }, (id, matches, halfWidth) => {
    console.log(`  ${id}: ${matches} matches, mean ± ${halfWidth.toFixed(1)} (${elapsed()})`);
  });
  console.log('| profile | matches | mean ± 95% | σ | upper bonus | Yachts/match | zeros | colour boxes scored | decision p50 / p95 ms |');
  console.log('|---|---|---|---|---|---|---|---|---|');
  for (const { id, stats: s, precise } of r.profiles) {
    console.log(
      `| ${id}${precise ? '' : ' (cap)'} | ${s.matches} | ${s.mean.toFixed(1)} ± ${s.halfWidth.toFixed(1)} | ${s.sigma.toFixed(1)} | ` +
        `${percent(s.upperBonus)} | ${s.yachtsPerMatch.toFixed(3)} | ${percent(s.zeroShare)} | ` +
        `${Number.isNaN(s.colourScored) ? '—' : percent(s.colourScored)} | ${s.decisionP50.toFixed(1)} / ${s.decisionP95.toFixed(1)} |`,
    );
  }
  for (const { pair, share } of r.headToHead) console.log(`${pair[0]} beats ${pair[1]} in ${percent(share)}`);
  console.log(`(${elapsed()})`);
}

function combos(seed: number, turns: number): void {
  for (const [rules, box] of [
    [colorRules, 'redFlush'],
    [colorRules, 'colorFullHouse'],
    [classicRules, 'yacht'],
  ] as const) {
    const c = makeChance(rules, box, turns, seed);
    console.log(`${box}: ${percent(c.share)} ± ${percent(c.halfWidth)} over ${c.turns} turns`);
  }
}

async function main(argv: readonly string[]): Promise<void> {
  const command = parseArgs(argv);
  if (command.command === 'combos') {
    combos(command.seed, command.turns);
    return;
  }
  const pool = new WorkerPoolRunner(command.workers ?? Math.max(1, availableParallelism() - 2));
  console.log(`${command.command} ${command.mode}: ${pool.size} workers`);
  try {
    await (command.command === 'tables' ? tables(command, pool) : report(command, pool));
  } finally {
    await pool.close();
  }
}

main(process.argv.slice(2)).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
