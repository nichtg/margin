# engine

Engine tests, all through `buildWorksheet` (the public seam) unless noted.

| File | Checks |
| --- | --- |
| `buildWorksheet.test.ts` | The seam end to end: Plan fields, Worksheet made, previous-Plan rebuilds. |
| `questionN.test.ts` | Finding "Question N" Questions; lines from several text pieces; Question Regions. |
| `questionLabels.test.ts` | Each starter and custom label form: QN, "Discussion N", "N.", "QN:" with hanging indents; near-misses and their fixes. |
| `questionContent.test.ts` | What a Question holds; crossing a page break; taller than a Worksheet page. |
| `subParts.test.ts` | Sub-part markers, kinds and Split Policy, content after the last Sub-part. |
| `frontMatter.test.ts` | Front Matter pages copied whole; content above Question 1 kept. |
| `ignoreZones.test.ts` | Auto and Manual Ignore Zones; Regions stay clear of them. |
| `endMarker.test.ts` | End Marker in Auto, Manual and None. |
| `fileIssues.test.ts` | Not a PDF, damaged, password, owner-password-only, Unreadable PDF; two-column warning. |
| `workingSpace.test.ts` | Working Space amount and style on the page; shrunk to share a page when a Question nearly fits. |
| `worksheetLayout.test.ts` | Worksheet page layout: margins, blocks per page, wide pages scaled. |
| `editorEdits.test.ts` | Question ids stable through rebuilds; discard (folds into the Question before), Sub-part splits that never change the Questions; edits re-applied afresh; `editQuestion`, `hasEdits`. |
| `boundaries.test.ts` | Moving starts and ends, shared boundaries, an end dragged past the next Questions joining them, splitting a Question; Earlier and Later one block per tap, Working Space still after the last content. |
| `promote.test.ts` | Making a skipped label match a Question. |
| `handMarking.test.ts` | Marking Questions and Sub-parts by hand on scans and no-Questions papers, and Question starts on papers whose Questions were found; numbering; renaming. |
