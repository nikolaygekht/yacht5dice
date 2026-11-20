// Boundary: the simulator's command line — `npm run sim -- <tables|report> <classic|color> [flags]`
// or `npm run sim -- combos [flags]`. Reads the arguments, owns the clock, the worker threads, the
// console and the files; everything else is the controllers' and the rules'.
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { classicRules, classicTables, colorRules, colorTables, magistr, roster } from '@yacht/engine';
import { parseArgs, type EffectCommand, type ReportCommand, type TablesCommand } from './args';
import { makeChance } from './combos';
import { WorkerPoolRunner } from './pool';
import { runDuels } from './runDuels';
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
  for (const h of r.headToHead) {
    console.log(`${h.pair[0]} beats ${h.pair[1]} in ${percent(h.share)} ± ${percent(h.halfWidth)} over ${h.duels} duels`);
  }
  console.log(`(${elapsed()})`);
}

async function effect(command: EffectCommand, pool: WorkerPoolRunner): Promise<void> {
  const blind = { ...magistr, id: 'magistr-blind', base: { ...magistr.base, tableAwareness: 0 } };
  const tables = command.mode === 'color' ? colorTables : classicTables;
  const job = { mode: command.mode, profiles: [magistr, blind] as const, tables, runSeed: command.runSeed };
  const run = await runDuels(pool, { ...command, job }, (duels, halfWidth) => {
    console.log(`  ${duels} duels, ± ${percent(halfWidth)} (${elapsed()})`);
  });
  const r = run.result;
  console.log(`the Magister reading the standings beats himself not reading them in ${percent(r.share)} ± ${percent(r.halfWidth)} over ${r.duels} duels${run.precise ? '' : ' (cap)'}`);
  console.log(`means: ${r.meanA.toFixed(1)} reading, ${r.meanB.toFixed(1)} not (${elapsed()})`);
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
    if (command.command === 'tables') await tables(command, pool);
    else if (command.command === 'report') await report(command, pool);
    else await effect(command, pool);
  } finally {
    await pool.close();
  }
}

main(process.argv.slice(2)).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
