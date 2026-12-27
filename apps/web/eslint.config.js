import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import eventDesk from '@event-desk/eslint-plugin';

const config = tseslint.config(
  {ignores: ['.next', 'next-env.d.ts']},
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: {'event-desk': eventDesk},
    rules: {
      // docs/rules/imports-and-exports.md and docs/rules/prop-and-parameter-ordering.md
      'event-desk/import-groups': 'error',
      'event-desk/no-default-export': 'error',
      'event-desk/prop-order': 'error',
    },
  },
  {
    // Tools load their config files, and Next.js its pages, by default export.
    files: ['*.config.{js,ts,mjs}', 'src/app/**/{page,layout,error,loading,not-found}.tsx'],
    rules: {'event-desk/no-default-export': ['error', {allowIdentifier: true}]},
  },
);

export default config;
