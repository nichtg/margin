# eslint-rules

Project ESLint rules, loaded by `../eslint.config.js` as plugin `local`.

| File | Purpose |
| --- | --- |
| `comments.js` | `local/comments`: comments in `//` style, at most two lines, no pointers to specs, ADRs or issues. Autofixes one-line block comments. |

## Connects

- `npm run lint` (also the first step of `npm run build`) runs them over `.js`, `.ts` and `.svelte`.

## Why and gotchas

- Tool directives (`eslint…`, `@ts-…`, `global`, `<reference`) are never counted as comments.
- CSS comments in `<style>` and stylesheets aren't linted by ESLint.
