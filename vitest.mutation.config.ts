// The tests StrykerJS runs (`npm run mutation`): every workspace's tests, without the ones that
// play whole matches in volume (`*.matches.test.ts` — bots playing whole matches, random play).
// Those prove legality and fairness at scale; under instrumentation they take seconds each and time
// out instead of telling which mutant they caught (DECISIONS.md D-013). `npm run verify` runs them
// as usual. The app's tests take part since its files are mutated too (D-054).
import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';

const volume = ['**/*.matches.test.ts'];

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', environment: 'node', include: ['*/test/unit/**/*.test.ts'], exclude: volume } },
      {
        test: {
          name: 'integration',
          environment: 'node',
          include: ['engine/test/integration/**/*.test.ts', 'sim/test/integration/**/*.test.ts'],
          exclude: volume,
        },
      },
      {
        // Cleanup by our own file: the plugin's path to its own is not found inside the sandbox.
        plugins: [svelte(), svelteTesting({ autoCleanup: false })],
        test: {
          name: 'integration-dom',
          environment: 'jsdom',
          include: ['app/test/integration/**/*.test.ts'],
          exclude: volume,
          setupFiles: ['app/test/support/cleanup.ts', 'app/test/support/dialog.ts'],
        },
      },
    ],
  },
});
