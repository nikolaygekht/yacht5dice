// Boundary: the simulator's command line — `npm run sim -- <tables|report|effect|check> <classic|color> [flags]`
// or `npm run sim -- combos [flags]`. Reads the arguments, owns the clock, the worker threads, the
// console and the files; everything else is the controllers' and the rules'.
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { classicRules, classicTables, colorRules, colorTables, magistr, roster } from '@yacht/engine';
import { parseArgs, type CheckCommand, type DominanceCommand, type EffectCommand, type ReportCommand, type TablesCommand } from './args';
import { makeChance } from './combos';
import { WorkerPoolRunner } from './pool';
import { runCheck } from './runCheck';
import { runDominance } from './runDominance';
import { runDuels } from './runDuels';
import { runReport } from './runReport';
import { replaceFile } from './replaceFile';
import { runTables } from './runTables';
import { tablesModule } from './tablesModule';

const started = performance.now();
const elapsed = () => `${((performance.now() - started) / 1000).toFixed(0)} s`;
const percent = (x: number) => `${(100 * x).toFixed(1)}%`;

async function tables(command: TablesCommand, pool: WorkerPoolRunner): Promise<void> {
  const run = await runTables(pool, command.options, (iteration, matches, unmet) => {
    console.log(`  iteration ${iteration}: ${matches} matches, ${unmet} cells over target (${elapsed()})`);
  });
  const file = fileURLToPath(new URL(`../../engine/src/bot/data/${command.mode}.ts`, import.meta.url));
  replaceFile(file, tablesModule(command.mode, run, command.options));
  for (const [i, it] of run.iterations.entries()) {
    console.log(`iteration ${i + 1}: mean ${it.meanGrand.toFixed(2)} over ${it.matches}${it.settled ? ', settled' : ''}`);
  }
  console.log(`${run.precise ? 'precise' : 'NOT precise'}; written ${file}`);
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

async function check(command: CheckCommand, pool: WorkerPoolRunner): Promise<void> {
  const c = await runCheck(pool, { ...command.options, profiles: roster }, (line) => console.log(`  ${line} (${elapsed()})`));
  console.log('| profile | tier | matches | mean ± 95% | σ | upper bonus | Yachts/match | zeros | decision p95 ms |');
  console.log('|---|---|---|---|---|---|---|---|---|');
  for (const { id, stats: s } of c.profiles) {
    const tier = roster.find((p) => p.id === id)?.tier[command.mode] ?? '';
    console.log(
      `| ${id} | ${tier} | ${s.matches} | ${s.mean.toFixed(1)} ± ${s.halfWidth.toFixed(1)} | ${s.sigma.toFixed(1)} | ` +
        `${percent(s.upperBonus)} | ${s.yachtsPerMatch.toFixed(3)} | ${percent(s.zeroShare)} | ${s.decisionP95.toFixed(1)} |`,
    );
  }
  for (const v of c.verdicts) console.log(`${v.pass ? 'PASS' : 'FAIL'}  ${v.criterion}: ${v.measured}`);
  const failed = c.verdicts.filter((v) => !v.pass).length;
  console.log(`${failed === 0 ? 'every criterion passes' : `${failed} of ${c.verdicts.length} fail`}; ${c.matches} matches, every one legal (${elapsed()})`);
  if (failed > 0) process.exitCode = 1;
}

async function dominance(command: DominanceCommand, pool: WorkerPoolRunner): Promise<void> {
  const tables = command.mode === 'color' ? colorTables : classicTables;
  const tallies = await runDominance(pool, { mode: command.mode, profiles: roster, tables, runSeed: command.runSeed, duels: command.duels });
  console.log('| holds of | judged | dominated | share, 95% | mean points lost |');
  console.log('|---|---|---|---|---|');
  for (const t of [...tallies].sort((a, b) => a.key.localeCompare(b.key))) {
    console.log(`| ${t.key} | ${t.holds} | ${t.dominated} | ${percent(t.dominated / Math.max(1, t.holds))} (${percent(t.low)}–${percent(t.high)}) | ${t.lost.toFixed(2)} |`);
  }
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
    if (command.command === 'tables') await tables(command, pool);
    else if (command.command === 'report') await report(command, pool);
    else if (command.command === 'check') await check(command, pool);
    else if (command.command === 'dominance') await dominance(command, pool);
    else await effect(command, pool);
  } finally {
    await pool.close();
  }
}

main(process.argv.slice(2)).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
