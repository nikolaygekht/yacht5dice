// Test support for mutation runs only (vitest.mutation.config.ts): Testing Library's cleanup after
// each test, as its own `@testing-library/svelte/vitest` does. That file, named by the plugin or by
// its package, is loaded by a path outside StrykerJS's sandbox and is not found there.
import { act, cleanup, setup } from '@testing-library/svelte';
import { beforeEach } from 'vitest';

beforeEach(async () => {
  await setup();
  return async () => {
    await act();
    cleanup();
  };
});
