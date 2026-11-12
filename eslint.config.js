import { defineConfig, globalIgnores } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';

const enginePurity = 'engine/ is pure: no clock, no Math.random, no browser or Node API (CLAUDE.md).';

export default defineConfig(
  globalIgnores(['**/dist/', '**/coverage/', '**/test-results/', '**/playwright-report/']),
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
      ],
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['node:*'], message: enginePurity }] },
      ],
    },
  },
);
