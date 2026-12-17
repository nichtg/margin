# tests

Vitest unit and integration tests, in Node. One subfolder per `src` area, plus shared fixtures and helpers. Each subfolder's README lists its files.

| Folder | Covers |
| --- | --- |
| `batch` | Running a Batch. |
| `engine` | Building Worksheets through `buildWorksheet`. |
| `ruleSets` | Rule Sets: Share Links, library, starters, validation, Rule Set Editor helpers. |
| `workspace` | The Workspace model and its Rule Set menu. |
| `ui` | Components rendered server-side and pure UI helpers. |
| `privacy` | No network or tracking; honest privacy copy. |
| `eslint-rules` | The project's own ESLint rules. |
| `lint` | The lint config: limits and the bundle guard. |
| `docs` | Folder READMEs kept in step with their folders. |
| `fixtures` | Synthetic Source PDFs and broken files. |
| `support` | Shared helpers. |

## Connects

- Imports `src` directly. Engine tests go through `buildWorksheet`, the public seam; UI tests render with `svelte/server` and read visible text.
- `../e2e/` covers what needs a real browser.

## Why and gotchas

- Real papers are copyrighted: every Source PDF is synthetic, from `fixtures/sourcePdf.ts`.
- Run from `D:/` (upper case): lowercase `d:` loads Vitest twice ("Cannot read properties of undefined (reading 'config')").
- Generated files (`paper.json`, `samplePaper.generated.ts`) use file snapshots: `npm test` fails when stale.
- Undo tests fake only `setTimeout`, `clearTimeout`, `Date`.
- Cloudflare Pages injects analytics at the edge, so no analytics code belongs in the repo; `noLeaks` bans it.
