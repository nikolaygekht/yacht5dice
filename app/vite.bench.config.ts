import { readFileSync } from 'node:fs';
import { defineConfig, mergeConfig } from 'vite';
import app from './vite.config';

// R2's measurement page built like the app — the worker one bundled file, as it ships — into its own
// folder, never into dist/ (step 011): `npx vite build --config vite.bench.config.ts`, then
// `npx vite preview --config vite.bench.config.ts --host` and open /bench.html, from a phone too.
// Over https — as the game will be served — when BENCH_CERT and BENCH_KEY name a certificate and its
// key (a self-signed one does: the phone is asked once to trust it).
const { BENCH_CERT: cert, BENCH_KEY: key } = process.env;

export default mergeConfig(
  app,
  defineConfig({
    build: { outDir: 'dist-bench', rollupOptions: { input: 'bench.html' } },
    preview: cert && key ? { https: { cert: readFileSync(cert), key: readFileSync(key) } } : {},
  }),
);
