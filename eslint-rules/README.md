# eslint-rules

Project ESLint rules, loaded by `../eslint.config.js` as plugin `local`.

| File | Purpose |
| --- | --- |
| `comments.js` | `local/comments`: comments in `//` style, at most two lines, no pointers to specs, ADRs or issues. Autofixes one-line block comments. |
| `sentenceCase.ts` | `copy/sentence-case`: flags capitalised glossary terms after the first word of user-facing strings and Svelte text in `src`. |

## Connects

- `npm run lint` (also the first step of `npm run build`) runs them over `.js`, `.ts` and `.svelte`.

## Why and gotchas

- Tool directives (`eslint…`, `@ts-…`, `global`, `<reference`) are never counted as comments.
- CSS comments in `<style>` and stylesheets aren't linted by ESLint.
- Sentence case: domain terms are capitalised in code and docs, lowercase in copy (`docs/GLOSSARY.md`). A term at a sentence start, or followed by a number, `N`, or a `{…}` placeholder (label text such as "Question 3"), is allowed. Import paths are skipped.
- Rule tests: `tests/eslint-rules/`, with ESLint's `RuleTester` inside Vitest (`tests/support/ruleTester.ts`).
