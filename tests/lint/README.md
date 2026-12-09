# lint

Tests of the lint config itself (`../../eslint.config.js`): each limit and guard fails where it should and passes where it should.

| File | Checks |
| --- | --- |
| `readable.test.ts` | The lint config itself: unused and unreachable code, complexity, nesting, parameter and function-length limits fail in TS and Svelte; long tests pass. |
| `importGuard.test.ts` | The bundle guard: UI and workspace code can't import the engine index or `engine/openSource` (with or without an extension); type imports and PDF-free modules pass. |

## Why and gotchas

- Limits come from a survey of `src` on `master` before they were turned on (highest values, then how many were over): complexity 21 (8 over 12), nesting 5 (7 over 3), parameters 6 (7 over 4), function length 86 lines (1 over 50). Each limit sits just above the bulk of the code; everything over it was refactored, not exempted.
- Tests and e2e are exempt from `max-lines-per-function`: a `describe` or Playwright journey callback holds its `it`s or steps in order, so it is long by design (26 test and 4 e2e callbacks were over 50 lines, up to 193). Splitting it would scatter one story across helpers. The other limits apply to tests too, and nothing in them was over.
- Both files set a 30s test timeout. A cold `ESLint` loads the whole config on its first lint, which overran Vitest's 5s default whenever other suites or worktrees shared the CPU.
