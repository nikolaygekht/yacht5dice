// R1 / R8 (BUILD-PLAN §3.2, GAME-DESIGN §8.7): the same seed gives the same bot decisions in every
// engine — Node (V8), Chromium (V8) and WebKit (JavaScriptCore). The harness is bundled with the
// engine here, at test time, and the very same code runs in Node and in the page.
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { build, type Rollup } from 'vite';

let bundle = '';

test.beforeAll(async () => {
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      minify: false,
      lib: { entry: fileURLToPath(new URL('../harness/replay.ts', import.meta.url)), formats: ['iife'], name: 'Harness' },
    },
  });
  bundle = ((Array.isArray(out) ? out[0] : out) as Rollup.RollupOutput).output[0].code;
});

const SEED = 2026;

test('every bot decision, every layer on, is the same in this browser as in Node', async ({ page }, info) => {
  test.skip(info.project.name.endsWith('phone'), 'the engine does not care about the viewport: once per browser engine');
  test.setTimeout(120_000);
  const inNode = runInNewContext(`${bundle}; Harness.replay(${SEED})`) as string;
  await page.setContent('<!doctype html><title>replay</title>');
  await page.addScriptTag({ content: bundle });
  const inPage = await page.evaluate((seed) => (globalThis as unknown as { Harness: { replay(s: number): string } }).Harness.replay(seed), SEED);
  expect(inNode.split('\n').length).toBeGreaterThan(400);
  expect(inPage).toBe(inNode);
});
