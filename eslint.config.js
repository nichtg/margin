// Lints comments only: `//` style, at most two lines, and no pointers to outside documents.
import tseslint from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import svelteParser from 'svelte-eslint-parser';
import comments from './eslint-rules/comments.js';

export default [
  { ignores: ['dist/', 'node_modules/', '.claude/'] },
  {
    files: ['**/*.{js,ts}'],
    languageOptions: { parser: tseslint.parser },
  },
  ...svelte.configs['flat/base'],
  {
    files: ['**/*.svelte'],
    languageOptions: { parser: svelteParser, parserOptions: { parser: tseslint.parser } },
  },
  {
    files: ['**/*.{js,ts,svelte}'],
    plugins: { local: { rules: { comments } } },
    rules: {
      'multiline-comment-style': ['error', 'separate-lines', { checkJSDoc: true }],
      'local/comments': 'error',
    },
  },
];
