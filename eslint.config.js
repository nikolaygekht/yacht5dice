import { defineConfig, globalIgnores } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';

const enginePurity =
  'engine/ is pure: no clock, no Math.random, no Math.exp / Math.pow / ** (they differ between engines), no browser or Node API (CLAUDE.md).';

export default defineConfig(
  globalIgnores(['**/dist/', '**/dist-bench/', '**/coverage/', '**/test-results/', '**/playwright-report/']),
  js.configs.recommended,
  tseslint.configs.strict,
  svelte.configs.recommended,
  {
    files: ['**/*.svelte'],
    languageOptions: {
      parserOptions: { parser: tseslint.parser, extraFileExtensions: ['.svelte'] },
    },
  },
  {
    files: ['app/src/**'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['scripts/**'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['engine/src/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...['Date', 'performance', 'crypto', 'setTimeout', 'setInterval', 'globalThis'].map(
          (name) => ({ name, message: enginePurity }),
        ),
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: enginePurity },
        // may differ in the last bits between browser engines: random/exp.ts instead (D-019)
        { object: 'Math', property: 'exp', message: enginePurity },
        { object: 'Math', property: 'pow', message: enginePurity },
      ],
      'no-restricted-syntax': [
        'error',
        { selector: "BinaryExpression[operator='**']", message: enginePurity },
        { selector: "AssignmentExpression[operator='**=']", message: enginePurity },
      ],
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['node:*'], message: enginePurity }] },
      ],
    },
  },
);
