import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          environment: 'node',
          include: ['*/test/unit/**/*.test.ts'],
        },
      },
      {
        // The engine's controllers and the simulator have nothing to do with a page: Node.
        test: {
          name: 'integration',
          environment: 'node',
          include: ['engine/test/integration/**/*.test.ts', 'sim/test/integration/**/*.test.ts'],
        },
      },
      {
        // svelteTesting: Svelte's browser build in jsdom, and cleanup after each test.
        plugins: [svelte(), svelteTesting()],
        test: {
          name: 'integration-dom',
          environment: 'jsdom',
          include: ['app/test/integration/**/*.test.ts'],
          setupFiles: ['app/test/support/dialog.ts'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['engine/src/**', 'app/src/**', 'sim/src/**'],
    },
  },
});
