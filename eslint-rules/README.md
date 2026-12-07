# eslint-rules

Project ESLint rules, loaded by `../eslint.config.js` as plugin `local`.

| File | Purpose |
| --- | --- |
| `noComments.ts` | `local/no-comments`: reports every script comment and Svelte HTML comment; autofix removes it, and its line when it stands alone. |
| `sentenceCase.ts` | `copy/sentence-case`: flags capitalised glossary terms after the first word of user-facing strings and Svelte text in `src`. |

## Connects

- `npm run lint` (also the first step of `npm run build`) runs them over `.js`, `.ts` and `.svelte`.

## Why and gotchas

- No comments: names carry the meaning, folder READMEs the why. Only tool directives stay, by explicit prefix: `eslint-disable`, `eslint-enable`, `@ts-expect-error`, `@ts-ignore`, `svelte-ignore`, `/// <reference`.
- Autofix gives a run of standalone comments one fix: ESLint skips fixes whose ranges touch in one pass.
- CSS comments (`<style>`, stylesheets) aren't seen by ESLint; `tests/ui/visualSystem.test.ts` fails on them.
- Sentence case: domain terms are capitalised in code and docs, lowercase in copy (`docs/GLOSSARY.md`). A term at a sentence start, or followed by a number, `N`, or a `{…}` placeholder (label text such as "Question 3"), is allowed. Import paths are skipped. The terms are `COPY_TERMS`; a test fails when one is missing from the glossary.
- Rule tests: `tests/eslint-rules/`, with ESLint's `RuleTester` inside Vitest (`tests/support/ruleTester.ts`).
