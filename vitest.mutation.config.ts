// The tests StrykerJS runs (`npm run mutation`): the engine's unit and integration tests, without
// the ones that play whole matches in volume (`*.matches.test.ts` — bots playing whole matches,
// random play). Those prove legality and fairness at scale; under instrumentation they take seconds
// each and time out instead of telling which mutant they caught (DECISIONS.md D-013). `npm run
// verify` runs them as usual.
import { defineConfig } from 'vitest/config';

const volume = ['**/*.matches.test.ts'];

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', environment: 'node', include: ['engine/test/unit/**/*.test.ts'], exclude: volume } },
      {
        test: {
          name: 'integration',
          environment: 'node',
          include: ['engine/test/integration/**/*.test.ts'],
          exclude: volume,
        },
      },
    ],
  },
});
