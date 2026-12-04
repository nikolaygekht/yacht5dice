// Step 011's gate: the bot decides in a real Web Worker — its question and its answer crossing as
// plain data (D-029) — and decides exactly as the engine does directly, in V8 and in JavaScriptCore;
// a worker that dies hands the rest to the page, the decisions unchanged (D-030). The harness and
// the worker are bundled here, at test time, from the very source the app ships.
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { build, type Rollup } from 'vite';
import type { Game } from '../harness/replay';

async function bundle(entry: string, name: string): Promise<string> {
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    build: { write: false, minify: false, lib: { entry: fileURLToPath(new URL(entry, import.meta.url)), formats: ['iife'], name } },
  });
  return ((Array.isArray(out) ? out[0] : out) as Rollup.RollupOutput).output[0].code;
}

let harness = '';
let worker = '';
let dying = '';

test.beforeAll(async () => {
  [harness, worker, dying] = await Promise.all([
    bundle('../harness/replay.ts', 'Harness'),
    bundle('../../app/src/bot/bot.worker.ts', 'BotWorker'),
    bundle('../harness/dying.worker.ts', 'DyingWorker'),
  ]);
});

const SEED = 2026;

interface InPage {
  replayVia(seed: number, decider: unknown, games?: readonly Game[]): Promise<string>;
  workerDecider(code: string): { decider: unknown; fallbackAsked(): number };
}

/** The harness's replay in this page, every decision asked of a worker running `code`. */
async function viaWorker(page: Page, code: string, games?: readonly Game[]): Promise<{ lines: string; fallbackAsked: number }> {
  await page.setContent('<!doctype html><title>worker</title>');
  await page.addScriptTag({ content: harness });
  return page.evaluate(
    async ({ code, seed, games }) => {
      const h = (globalThis as unknown as { Harness: InPage }).Harness;
      const { decider, fallbackAsked } = h.workerDecider(code);
      const lines = await h.replayVia(seed, decider, games);
      return { lines, fallbackAsked: fallbackAsked() };
    },
    { code, seed: SEED, games },
  );
}

const inNode = (games?: readonly Game[]): string =>
  runInNewContext(`${harness}; Harness.replay(${SEED}${games ? `, ${JSON.stringify(games)}` : ''})`) as string;

test.skip(({ viewport }) => (viewport?.width ?? 0) < 900, 'the engine does not care about the viewport: once per browser engine');

test('every bot decision made in a real worker is the one Node makes directly', async ({ page }) => {
  test.setTimeout(180_000);
  const { lines, fallbackAsked } = await viaWorker(page, worker);
  const expected = inNode();
  expect(expected.split('\n').length).toBeGreaterThan(400);
  expect(lines).toBe(expected);
  expect(fallbackAsked).toBe(0); // the worker decided them all
});

test('a worker that dies mid-match hands the rest to the page, the decisions unchanged (D-030)', async ({ page }) => {
  test.setTimeout(120_000);
  const games: Game[] = [{ rules: 'color', profile: 'magistr' }];
  const { lines, fallbackAsked } = await viaWorker(page, dying, games);
  expect(lines).toBe(inNode(games));
  const decisions = lines.split('\n').length - 1;
  expect(fallbackAsked).toBe(decisions - 49); // the 50th and every one after it
});
