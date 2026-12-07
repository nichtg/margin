# eslint-rules

Tests for the project's own ESLint rules in `../../eslint-rules/`.

| File | Checks |
| --- | --- |
| `noComments.test.ts` | Comment ban: comments and Svelte HTML comments reported and removed, tool directives kept. |
| `sentenceCase.test.ts` | Sentence-case copy rule: flagged terms, allowed sentence starts, label text and placeholders, in TS and Svelte; every term is in the glossary. |
