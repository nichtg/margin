// Lints comment style, readable and concise code, and dead code.
import tseslint from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import svelteParser from 'svelte-eslint-parser';
import comments from './eslint-rules/comments.js';
import sentenceCase from './eslint-rules/sentenceCase.ts';

// Readable and concise: recommended rule sets, size limits calibrated against the code, and no dead code.
const readable = [
  ...tseslint.configs.recommended,
  ...svelte.configs['flat/recommended'],
  {
    files: ['**/*.{js,ts,svelte}'],
    rules: {
      complexity: ['error', 12],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'no-unreachable': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
    },
  },
  {
    files: ['src/**/*.{js,ts,svelte}', 'scripts/**/*.{js,ts}', 'eslint-rules/**/*.{js,ts}'],
    rules: {
      'max-lines-per-function': ['error', { max: 50, skipBlankLines: true, skipComments: true }],
    },
  },
];

export default [
  { ignores: ['dist/', 'node_modules/', '.claude/'] },
  ...readable,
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
  {
    files: ['src/**/*.{ts,svelte}'],
    plugins: { copy: { rules: { 'sentence-case': sentenceCase } } },
    rules: { 'copy/sentence-case': 'error' },
  },
  {
    files: ['src/ui/**/*.{ts,svelte}', 'src/workspace/**/*.{ts,svelte}'],
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '(^|/)engine(/index)?$',
              allowTypeImports: true,
              message: 'The engine index pulls pdf-lib and pdf.js into the main bundle. Import from engine/editorEdits, engine/boundaries or engine/fileMessages instead.',
            },
            {
              regex: '(^|/)engine/openSource$',
              allowTypeImports: true,
              message: 'engine/openSource opens PDFs with pdf-lib and pdf.js. Leave PDF work to the worker; import from engine/editorEdits, engine/boundaries or engine/fileMessages instead.',
            },
          ],
        },
      ],
    },
  },
];
