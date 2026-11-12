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
        // svelteTesting: Svelte's browser build in jsdom, and cleanup after each test.
        plugins: [svelte(), svelteTesting()],
        test: {
          name: 'integration',
          environment: 'jsdom',
          include: ['*/test/integration/**/*.test.ts'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['engine/src/**', 'app/src/**'],
    },
  },
});
