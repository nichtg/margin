# scripts

Generators for committed assets. Run by hand when the source changes; never at build time.

| File | Purpose |
| --- | --- |
| `landingPaper.ts` | Builds the landing page's synthetic paper, runs the engine on it, records each block's place on paper and Worksheet → `src/ui/landing/paper.json`. Run `npm run landing:paper`. |
| `samplePaper.ts` | Builds the sample paper Rule Set mode previews on → `src/ui/ruleSets/samplePaper.generated.ts` (base64). Run `npm run sample:paper`. |
| `checkBundleBudget.ts` | CI step after the build: fails when the tool's entry chunk and its preloads in `dist/app.html` pass `BUDGET_KB`. Run `node scripts/checkBundleBudget.ts`. |
| `make_label_examples.py` | Renders the label-style mock-ups in `docs/label-examples/` for the hover help. Run `python scripts/make_label_examples.py docs/label-examples` (Windows fonts, Pillow). |

## Connects

- TS scripts use `tests/fixtures/sourcePdf.ts` and the real engine (`src/engine`).
- npm scripts run them through Vitest `--update` on `tests/ui/landingPaper.test.ts` and `tests/ui/samplePaper.test.ts` (file snapshots); `npm test` fails when an output is stale.

## Why and gotchas

- Bundle budget guards against pdf-lib or pdf.js reaching the main bundle (~145 kB → 1.2 MB). Raise `BUDGET_KB` only on purpose. `chunkSizeWarningLimit` in `vite.config.ts` sits just above the pdf.js chunk.
- Synthetic papers only: real papers are copyrighted.
- `samplePaper.ts` fixes PDF metadata dates, so the same script always writes the same bytes.
- Sample paper is inlined as base64, not fetched: `fetch` is banned in `src`.
- `landingPaper.ts` finds each block on the Worksheet by its longest line, which is unique on the paper. Working Space = gap down to the next block on the same page.
- Label mock-ups: original wording imitating real layouts; Question Labels highlighted yellow, Sub-part markers blue.
