# tests

Vitest unit and integration tests, in Node. One subfolder per `src` area, plus shared fixtures and helpers. Listed here by path; subfolders have no README of their own.

## batch

| File | Checks |
| --- | --- |
| `batch/batch.test.ts` | `checkBatchSize`, `runBatch` (order, progress, abort), `buildItem`, `zipWorksheets` (names, de-duplication). |
| `batch/fileIssues.test.ts` | A Batch with damaged, password and non-PDF files still finishes the rest. |

## engine (all through `buildWorksheet` unless noted)

| File | Checks |
| --- | --- |
| `engine/buildWorksheet.test.ts` | The seam end to end: Plan fields, Worksheet made, previous-Plan rebuilds. |
| `engine/questionN.test.ts` | Finding "Question N" Questions; lines from several text pieces; Question Regions. |
| `engine/questionLabels.test.ts` | Each starter and custom label form: QN, "Discussion N", "N.", "QN:" with hanging indents. |
| `engine/questionContent.test.ts` | What a Question holds; crossing a page break; taller than a Worksheet page. |
| `engine/subParts.test.ts` | Sub-part markers, kinds and Split Policy, content after the last Sub-part. |
| `engine/frontMatter.test.ts` | Front Matter pages copied whole; content above Question 1 kept. |
| `engine/ignoreZones.test.ts` | Auto and Manual Ignore Zones; Regions stay clear of them. |
| `engine/endMarker.test.ts` | End Marker in Auto, Manual and None. |
| `engine/fileIssues.test.ts` | Not a PDF, damaged, password, owner-password-only, Unreadable PDF; two-column warning. |
| `engine/workingSpace.test.ts` | Working Space amount and style on the page. |
| `engine/worksheetLayout.test.ts` | Worksheet page layout: margins, blocks per page, wide pages scaled. |
| `engine/editorEdits.test.ts` | Question ids stable through rebuilds; discard, Sub-part splits; edits re-applied afresh; `editQuestion`, `hasEdits`. |
| `engine/boundaries.test.ts` | Moving starts and ends, shared boundaries, splitting a Question. |
| `engine/promote.test.ts` | Making a skipped label match a Question. |
| `engine/handMarking.test.ts` | Marking Questions and Sub-parts by hand on scans and no-Questions papers; numbering; renaming. |

## ruleSets

| File | Checks |
| --- | --- |
| `ruleSets/codec.test.ts` | Share Links round trip; frozen format-1 samples still decode; bad input messages; import of anything. |
| `ruleSets/library.test.ts` | Library CRUD, starters read-only, importing with name clashes. |
| `ruleSets/starters.test.ts` | The three starters, read-only; a copy can change. |
| `ruleSets/validate.test.ts` | Every validation message and field. |
| `ruleSets/preview.test.ts` | Preview overlays, readout, manual bands (`src/ui/ruleSets/preview.ts`). |
| `ruleSets/summaries.test.ts` | Closed-section summaries and field → section (`src/ui/ruleSets/summaries.ts`). |

## workspace

| File | Checks |
| --- | --- |
| `workspace/workspace.test.ts` | The Workspace model: progress, cancel, selection, statuses, groups, remove/Undo, settings rebuilds, edits during rebuilds, re-run, hand-marks, download. |
| `workspace/ruleSetMenu.test.ts` | Rule set menu: choosing, import dialog, edit, duplicate, delete, share, last-used. |
| `workspace/shareLinkArrival.test.ts` | Opening with a Share Link; forwarding from the landing page. |

## ui (server-side render or pure helpers; no browser)

| File | Checks |
| --- | --- |
| `ui/workspaceShell.test.ts` | Set-up card, progress card, top bar and batch list wording. |
| `ui/failures.test.ts` | Batch list groups, failure cards, Remove and ZIP messages. |
| `ui/batchSettings.test.ts` | Batch settings radios and switch; the panel's settings group. |
| `ui/editor.test.ts` | Editor overlays, page ranges, status line, zoom, handles, mark helpers, Question panel. |
| `ui/phone.test.ts` | Phone paper picker, preview line, drop button, set-up card. |
| `ui/previewPapers.test.ts` | Which papers the preview can show, start paper, picker groups. |
| `ui/landing.test.ts` | Landing page wording; banned claims. |
| `ui/visualSystem.test.ts` | Token contrast (WCAG 2.2 AA), no CSS comments, no hard-coded colours, hover only in `@media (hover: hover)`, no `outline: none`. |
| `ui/landingPaper.test.ts` | `src/ui/landing/paper.json` matches the script's output (`npm run landing:paper` updates it). |
| `ui/samplePaper.test.ts` | Sample paper module matches the script; what the starters find on it (`npm run sample:paper` updates it). |

## privacy

| File | Checks |
| --- | --- |
| `privacy/noLeaks.test.ts` | No network APIs or third-party tags in `src` or entry pages; localStorage only in `browserLibrary.ts`, only two keys. |
| `privacy/privacyNote.test.ts` | The privacy line says PDFs are never sent; no claims Margin can't back up. |

## eslint-rules

| File | Checks |
| --- | --- |
| `eslint-rules/noComments.test.ts` | Comment ban: comments and Svelte HTML comments reported and removed, tool directives kept. |
| `eslint-rules/sentenceCase.test.ts` | Sentence-case copy rule: flagged terms, allowed sentence starts, label text and placeholders, in TS and Svelte; every term is in the glossary. |

## lint

| File | Checks |
| --- | --- |
| `lint/readable.test.ts` | The lint config itself: unused and unreachable code, complexity, nesting, parameter and function-length limits fail in TS and Svelte; long tests pass. |
| `lint/importGuard.test.ts` | The bundle guard: UI and workspace code can't import the engine index or `engine/openSource` (with or without an extension); type imports and PDF-free modules pass. |

## docs

| File | Checks |
| --- | --- |
| `docs/folderReadmes.test.ts` | Every source and test folder has a README listing exactly its files. |

## fixtures

| File | Purpose |
| --- | --- |
| `fixtures/sourcePdf.ts` | `makeSourcePdf`: synthetic Source PDFs (text, images, rules, headers, page sizes). |
| `fixtures/fileIssues.ts` | Broken files: `passwordProtect`, `truncate`, `ownerPasswordOnly`. |
| `fixtures/sourcePdf.test.ts` | The fixture generator itself. |

## support

| File | Purpose |
| --- | --- |
| `support/visibleText.ts` | `readVisibleText`: text actually visible on each Worksheet page (clip-aware). |
| `support/pdfImages.ts` | `countImagesPerPage`. |
| `support/ruleSets.ts` | `questionNRuleSet`, `defaultOptions`. |
| `support/css.ts` | Stylesheet scanning, CSS rules with their at-rules, root tokens, contrast. |
| `support/ruleTester.ts` | ESLint `RuleTester` wired to Vitest; `svelte(code)` for Svelte cases. |
| `support/readmes.ts` | `readmeProblems`: the folder README check. |

## Connects

- Imports `src` directly. Engine tests go through `buildWorksheet`, the public seam; UI tests render with `svelte/server` and read visible text.
- `../e2e/` covers what needs a real browser.

## Why and gotchas

- Real papers are copyrighted: every Source PDF is synthetic, from `fixtures/sourcePdf.ts`. Text `y` = baseline; image `y` = top edge; points from top-left.
- pdf.js reports text clipped away by a form's box: compare Worksheet text with `readVisibleText`, never raw text items.
- Password fixture isn't really encrypted: readers stop at the password. Owner-password-only fixture opens, but copying without decrypting gives garbage.
- Run from `D:/` (upper case): lowercase `d:` loads Vitest twice ("Cannot read properties of undefined (reading 'config')").
- Generated files (`paper.json`, `samplePaper.generated.ts`) use file snapshots: `npm test` fails when stale.
- Undo tests fake only `setTimeout`, `clearTimeout`, `Date`.
- Cloudflare Pages injects analytics at the edge, so no analytics code belongs in the repo; `noLeaks` bans it.
- `readVisibleText` drops pdf.js's whitespace-only items and matches items to drawn runs by text, since pdf.js leaves out some runs (e.g. off the page).
