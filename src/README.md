# src

The app: turns Source PDFs into Worksheets, in the browser only.

| File | Purpose |
| --- | --- |
| `app.ts` | Entry for `app.html` (the tool at `/app`): mounts `ui/App.svelte`, loads `ui/app.css`. |
| `landing.ts` | Entry for `index.html` (landing page at `/`): forwards Share Links to the tool, mounts `ui/landing/Landing.svelte`. |

## Folders

| Folder | Holds |
| --- | --- |
| `engine/` | Source PDF + Rule Set → Plan + Worksheet. Pure; runs in the worker and in Node tests. |
| `pdf/` | pdf.js wrappers: text items and painted graphics per page. |
| `batch/` | Runs a Batch one file at a time; Batch limits; ZIP of Worksheets. |
| `worker/` | Engine in a Web Worker, and the UI-side client. |
| `ruleSets/` | Rule Set library, starters, validation, Share Link and Rule Set File codec. |
| `workspace/` | Tool state models (Workspace, rule set menu, Share Link arrival). No DOM, no Svelte state. |
| `ui/` | Svelte components and styles. |

## Flow

Drop → `ui/` → `workspace/` (`Workspace.add`) → `batch/runBatch` → `worker/engineClient` → worker → `engine/buildWorksheet` → Plan + Worksheet back → `workspace/` state → `ui/` renders.

## Why

- Two pages, two entries: tool lives at root `app.html` so Cloudflare Pages and `vite preview` both serve `/app` with no redirect.
- Landing forwards old Share Links before drawing anything.
- No PDF ever leaves the device: no `fetch` or other network calls in `src` (`tests/privacy/noLeaks.test.ts`).
