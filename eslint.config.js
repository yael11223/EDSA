import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/**', '.verification/**', 'coverage/**'] },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.node,
    },
  },
  {
    files: ['frontend/**/*.js'],
    languageOptions: {
      sourceType: 'script',
      globals: { ...globals.browser, bootstrap: 'readonly', AOS: 'readonly' },
    },
  },
];
