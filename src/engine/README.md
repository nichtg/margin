# engine

Source PDF + Rule Set + editor edits → Plan (what Margin found) + Worksheet PDF. Pure: no DOM, runs in the worker and in Node tests.

| File | Purpose |
| --- | --- |
| `index.ts` | Public seam: `buildWorksheet`, edit helpers, types. Pulls in pdf-lib and pdf.js. |
| `types.ts` | Seam types: Rule Set shape (format 1), WorksheetOptions, BuildRequest, Plan, PlannedQuestion, EditorEdits, Band (a top and bottom on a page), Region, PlanLayout. |
| `buildWorksheet.ts` | The pipeline: open → read text and graphics → Ignore Zones → labels → End Marker → Questions → Sub-parts → edits → layout → render. Reuses a previous Plan to skip detection. |
| `openSource.ts` | Opens a Source PDF with pdf.js (text) and pdf-lib (copying), or says why it can't (not PDF, damaged, password). |
| `fileMessages.ts` | Messages and `InvalidReason` for files Margin can't open. PDF-free. |
| `textLines.ts` | Groups pdf.js text items into lines in reading order; `onSameLine`, shared with the two-column check. |
| `pageContent.ts` | `Mark`: everything printed on a page (text line, image, path), per page. |
| `sourceChecks.ts` | Unreadable PDF check, no-questions message, two-column warning. |
| `ignoreZones.ts` | Auto-detects repeated headers and footers; turns zones into each page's content band. |
| `questionLabels.ts` | Question Label regex from a Rule Set; finds candidates; accepts them in sequence; near-misses and the label fix that would accept each; `withLabelFix` applies a fix (the Rule Set preview reuses it). |
| `endMarker.ts` | Finds the End Marker line (Auto phrases or Manual text). |
| `questionRanges.ts` | Cuts content bands into Regions between Question starts; Front Matter; heading-above-label start. |
| `subParts.ts` | Finds Sub-part markers and the Question kind (plain, structured, mcq). |
| `questionKinds.ts` | Name and Split Policy setting per Question kind. |
| `editorEdits.ts` | Applies EditorEdits to detected Questions; `editQuestion`, `hasEdits`. PDF-free. |
| `boundaries.ts` | Moved starts/ends and added Questions: `placeQuestions`, `moveBoundary` (an end dropped past the next Question joins it), `lastRunningOn`, `stepBoundary` (one block per tap), `splitQuestion`, `promoteCandidate`, `nextQuestionId`. PDF-free. |
| `handMarks.ts` | Hand-marking: `markQuestion` (inside a found Question it splits it, keeping its Sub-parts), `markSubPart`, `renameQuestion`, numbering in page order. PDF-free. |
| `workingSpacePieces.ts` | Splits a Question into pieces that each get Working Space (one per run of merged Sub-parts), with each piece's label ("2" or "2(a)"). |
| `worksheetLayout.ts` | Where everything goes on the Worksheet: blocks from a Plan (Front Matter, one per Working Space piece, labelled "2(a)") and the page layout (slices of source pages, Working Space boxes). PDF-free, shared with the Rule Set preview. |
| `renderWorksheet.ts` | Draws a laid-out Worksheet with pdf-lib; lined or grid Working Space. |

## Connects

- Uses `../pdf/` for text items and graphics.
- Called by `../worker/engine.worker.ts`; tests call `buildWorksheet` directly.
- UI and workspace import types, and PDF-free helpers by file.

## Why and gotchas

- **Bundle:** UI and workspace code must import `editorEdits`, `boundaries`, `handMarks`, `fileMessages`, `workingSpacePieces`, `worksheetLayout` by file, never `index.ts` or `openSource.ts`. Those drag pdf-lib + pdf.js into the main bundle (~145 kB → 1.2 MB). Lint (`no-restricted-imports`) and the CI bundle budget enforce it.
- **Edits by id** (ADR 0003): detection ids are `d1, d2…` in order, stable for the same paper and Rule Set. Added Questions bring their own id (`e1, e2…` from `nextQuestionId`), minted by the caller so the engine stays pure.
- Every build applies edits afresh to `plan.detected`; edits never stack, and removing one undoes it. Unknown ids ignored.
- **The Plan passed to an edit function must already include the edits passed with it**: its `questions` must be `plan.detected` with those edits applied (`applyEditorEdits`). A Plan from before those edits gives overlapping or repeated Questions. `../workspace/` keeps the two together.
- Edit helpers return the **same edits object** when they refuse (a start dragged up past the Question above, point outside). Callers compare by reference.
- An end dropped at or past the end of the Question below joins it: every Question the drop passes is made "Not a question" (it runs on from the one before), and the boundary between the last one passed and the next moves to the drop, or the last one passed ends there. One edits object, so one Undo. A start can't join upward: "Not a question" only joins the Question before, so that drag is refused.
- A Question's end is the end of its run: the Question and the "Not a question"s that run on from it (`lastRunningOn`). `moveBoundary` and `stepBoundary` move an end from there.
- A boundary set back where detection had it is dropped, so edits stay minimal. A detected end = next detected start.
- `subPartSplits` keyed by index of the Sub-part **after** the boundary (1 = between first and second). Indices refer to Sub-parts after any re-cut.
- A part cut from a Question (`splitQuestion` with no name) has no name of its own: `placeQuestions` names every part cut from the same Question in page order, its label then a letter ("Q3(a)", "Q3(b)"), so names never repeat. The letter is glued to the label, so a cut part's name can read like one of the Question's own Sub-parts.
- An added Question takes kind and Sub-parts from its parent **as detected**, not as cut by the same edits; otherwise the second half of a split loses its Sub-parts.
- Every openable paper's Plan has `layout` (unreadable: whole pages are bands), so hand-marked Questions rebuild without detection. `status` keeps what detection found (`unreadable`, `no-questions`) even once hand-marks make a Worksheet.
- A block is a run of printed marks on a page whose tops and bottoms overlap; tightly set lines of a paragraph make one block. `stepBoundary` moves an edge to the next block's top (the last block's bottom at the end of the paper), through `moveBoundary`, so the same refusals apply.
- Moved ends are trimmed to content: a handle dropped in blank space snaps back to the last line.
- Ignore Zones: Question Labels never count as repeated header or footer. Auto leaves a zone off a page where it would cut unrepeated content.
- Label tops sit about one font size above the baseline; descenders a quarter of it below. Glyph boxes are estimates.
- Encrypted vs damaged: loaded first without decrypting to tell them apart. Owner-password-only files open with the empty user password and are decrypted, or copied pages come out as garbage.
- `%PDF-` header may sit anywhere in the first kilobyte, as readers accept.
- pdf-lib measures y up from the page bottom; everything here is top-down points, flipped at the pdf-lib edge.
- Labels accepted in sequence: the first may be any number; after N comes N+1 or NA, after NA comes NB or N+1. A label stands apart: nothing word-like before it, only a space or line end after.
- Near-misses: a line that starts with a word, a number and only symbols after it ("Qn 1.", "Question 3*") but holds no label candidate. Kept only with a symbol after the number or a lookalike on another line, so prose like "Find 3 values" stays out, and never for a number already found. Its fix is the label word and/or symbol to add, tried with the real label pattern (word alone first); none with an advanced pattern or when no such fix matches. Its box width is estimated from the font size.
- A short heading directly above a label starts the Question if it doesn't end like a sentence and sits closer to the label than to the line above.
- End Marker, Auto: compared without decoration (`= - — * _`), spacing or case; other punctuation stays, so "end;" or "Answers:" isn't one. Manual: words only. Looked for after the first Question; labels after it dropped.
- Auto Ignore Zones: repeated on more than half the pages and at least two; only the top and bottom `EDGE_SEARCH_FRACTION` of a page searched; digits normalised so page numbers match.
- Unreadable PDF: under `MIN_CHARS_PER_PAGE` visible characters per page on average. Two-column check uses long lines only, so "[5 marks]" on the right isn't a column.
- Sub-parts: outermost style (furthest left) with two or more markers wins. One Sub-part alone makes the Question plain. mcq = every Sub-part has its own option list; options are never split points. The first Sub-part holds the stem.
- Layout: a block that doesn't fit with its Working Space starts a new page, unless ¼ or ½ page Working Space misses by no more than a tenth of the printable height: then it stays and its Working Space shrinks to the bottom margin. Working Space never runs onto the next page; a Region taller than a page is cut at a gap between lines. Crops wider than the Worksheet scale down. "2 pages" Working Space (`full`) = a whole blank page less margins; "1 page" (`page`) starts each Question on a new page and leaves the rest of it.
- Discarded Question: its content runs on from the Question before, or joins Front Matter.
