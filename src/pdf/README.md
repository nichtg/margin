# pdf

Thin pdf.js wrappers: what is printed on each page of a PDF, in top-left page coordinates (points).

| File | Purpose |
| --- | --- |
| `pdfjs.ts` | Single import point for pdf.js (legacy build). |
| `readPdfText.ts` | Every text item per page: text, x, baseline, width, font size, font id. |
| `readPdfGraphics.ts` | Bounding boxes of painted images and vector paths per page, from the operator list. |

## Connects

- `../engine/` reads both to find lines, marks, Ignore Zones and Questions.
- `../worker/engine.worker.ts` sets `GlobalWorkerOptions.workerSrc`.
- UI loads `pdfjs.ts` lazily (dynamic import) to draw pages on canvases.

## Why and gotchas

- Legacy build: runs in browsers and in Node (Vitest) alike.
- pdf.js detaches the buffer it is given: pass a copy (`bytes.slice()`).
- Text transform: `(e, f)` = baseline origin, y up from the bottom; length of `(c, d)` = font size.
- Graphics: a path ended with `endPath` is only a clip, not painted; left out. A form's own matrix applies until its matching end. Images fill the unit square, scaled by the CTM.
- Standard fonts aren't needed for graphics; their warning is silenced.
- Heavy: never import from main-bundle code except lazily.
