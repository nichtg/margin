# scripts

Generators for committed assets, run by hand when the source changes and never at build time, plus the checks below that run outside `npm test`.

| File | Purpose |
| --- | --- |
| `landingPaper.ts` | Builds the landing page's synthetic paper, runs the engine on it, records each block's place on paper and Worksheet → `src/ui/landing/paper.json`. Run `npm run landing:paper`. |
| `linkPreview.ts` | Draws the 1200×630 link preview (paper beside its Worksheet, from `src/ui/landing/paper.json`, with the wordmark, on Desk Cream) → `public/link-preview.png`. Run `npm run link:preview`. |
| `cffFont.ts` | Reads glyph outlines and widths from a bare CFF font (pdf.js's Foxit serif fonts) for `linkPreview.ts`. |
| `raster.ts` | Anti-aliased polygon fill on an RGB canvas; rectangles, rounded rectangles, `hex` colours. |
| `png.ts` | Encodes and decodes 8-bit RGB PNGs (unfiltered rows only). |
| `samplePaper.ts` | Builds the sample paper the landing page's "Try it with a sample paper" adds to the Batch → `src/ui/ruleSets/samplePaper.generated.ts` (base64). Run `npm run sample:paper`. |
| `checkBundleBudget.ts` | CI step after the build: fails when the tool's entry chunk and its preloads in `dist/app.html` pass `BUDGET_KB`. Run `node scripts/checkBundleBudget.ts`. |
| `e2eLinux.ts` | Runs the Playwright journeys on Linux, as CI does: the official Playwright image for the installed version, a fresh `npm ci` and build inside it, results in `test-results/`. Run `npm run test:e2e:linux` (needs Docker), with Playwright arguments after `--`. |
| `make_label_examples.py` | Renders the label-style mock-ups in `docs/label-examples/` for the hover help. Run `python scripts/make_label_examples.py docs/label-examples` (Windows fonts, Pillow). |

## Connects

- TS scripts use `tests/fixtures/sourcePdf.ts` and the real engine (`src/engine`).
- `linkPreview.ts` reads `src/ui/landing/paper.json`, its colours from the `src/ui/app.css` tokens (via `tests/support/css.ts`) and the fonts in `node_modules/pdfjs-dist/standard_fonts`. `npm run link:preview` runs it with Node; `tests/ui/linkPreview.test.ts` fails when `public/link-preview.png` differs from what it draws.
- npm scripts run them through Vitest `--update` on `tests/ui/landingPaper.test.ts` and `tests/ui/samplePaper.test.ts` (file snapshots); `npm test` fails when an output is stale.

## Why and gotchas

- Bundle budget guards against pdf-lib or pdf.js reaching the main bundle. Raise `BUDGET_KB` only on purpose. `chunkSizeWarningLimit` in `vite.config.ts` sits just above the pdf.js chunk.
- It measures the entry chunk plus its modulepreloads, in raw bytes, because the entry alone misses the trap: Vite puts shared code in a preloaded chunk. When the budget was set: entry 266 kB + preload 189.5 kB = 455.5 kB (about 142 kB gzipped, the spec's "about 145 kB"). With the engine index imported into workspace code: entry 265 kB (unchanged) + preload 1,277.5 kB = 1,542.6 kB (the spec's "1.2 MB" is that preload chunk). The 525 kB budget sits between the two. It was 520 kB until the tool's own code reached 520.5 kB (#106, #107), with pdf-lib and pdf.js still outside.
- Synthetic papers only: real papers are copyrighted.
- `samplePaper.ts` fixes PDF metadata dates, so the same script always writes the same bytes.
- Sample paper is inlined as base64, not fetched: `fetch` is banned in `src`.
- `landingPaper.ts` finds each block on the Worksheet by its longest line, which is unique on the paper. Working Space = gap down to the next block on the same page; the last block on a page gets the full gap, or less when shrunk to the foot of the page.
- Link preview: drawn in plain TypeScript (no browser, no system fonts) so every machine draws the same pixels. The staleness test compares decoded pixels, not PNG bytes, since zlib output can vary between Node versions. Redraw after `npm run landing:paper`, a token change, or a pdfjs-dist upgrade (it changes the fonts).
- The link preview tags in `index.html` use the live origin (`https://margin-293.pages.dev`, see the root README): chats need absolute image URLs, so branch previews show the live picture.
- `cffFont.ts` maps characters to glyphs through CFF standard string ids (ASCII, `'`, `²`); it throws on any other character, so add one there when the paper needs it.
- Label mock-ups: original wording imitating real layouts; Question Labels highlighted yellow, Sub-part markers blue. Drawn 400px wide and saved at double that, so the pop-up (480px) shows them at about full size: break lines by hand to fit 360px, since the script doesn't wrap.
