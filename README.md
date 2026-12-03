# margin

Live at **https://margin-293.pages.dev** (Cloudflare Pages, deployed from `master`; every other branch gets a preview link).

## Development

```sh
npm install
npm run dev     # local dev server
npm test        # Vitest
npm run build   # type-check and static production build in dist/
```

- `src/engine/` – the Engine seam, `buildWorksheet(sourcePdf, ruleSet, options, reviewOverrides, previousPlan?)`.
- `src/worker/` – the Web Worker that runs the Engine, and the UI-side `EngineClient`.
- `src/pdf/` – pdf.js adapters (`readPdfText`, `readPdfGraphics`).
- `src/batch/` – runs a **Batch** one Source PDF at a time and zips the Worksheets.
- `src/ruleSets/` – **Rule Set** starters, validation, library storage, and Share Link / file encoding.
- `src/ui/` – Svelte UI.
- `tests/fixtures/sourcePdf.ts` – synthetic **Source PDF** generator. Never commit real papers.
