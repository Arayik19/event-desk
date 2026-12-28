import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import eventDesk from '@event-desk/eslint-plugin';

export default tseslint.config(
  {ignores: ['dist']},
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
    // Tools load their config files by default export.
    files: ['*.config.{js,ts}'],
    rules: {'event-desk/no-default-export': 'off'},
  },
);
