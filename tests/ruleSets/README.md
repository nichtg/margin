# ruleSets

Rule Set tests: Share Links, the library, starters, validation, and the Rule Set Editor helpers.

| File | Checks |
| --- | --- |
| `codec.test.ts` | Share Links round trip; frozen format-1 samples still decode; bad input messages; import of anything. |
| `library.test.ts` | Library CRUD, starters read-only, importing with name clashes. |
| `starters.test.ts` | The three starters, read-only; a copy can change. |
| `validate.test.ts` | Every validation message and field. |
| `preview.test.ts` | Preview overlays (each Question's Working Space count where it ends, merged Sub-parts), readout, manual bands; near-misses grouped by fix in page order on PDF fixtures, nothing fixable, advanced pattern, highlight boxes; one-tap fixes for a missing word, preset and custom symbol, "Added …" lines, headline hiding, the result line and the Batch count (`src/ui/ruleSets/preview.ts`). |
| `fixHistory.test.ts` | The result line of a one-tap fix: waits for a build from the current draft, and uses only a Batch count made from it (`src/ui/ruleSets/fixHistory.ts`). |
| `previewRun.test.ts` | The preview run with a gated build and fake timers: one build per pause, late builds ignored for a changed draft or paper, build errors kept and cleared, which validation errors stop the preview, no label words finding no Questions, fresh bytes per build, one-tap fixes and when Undo is offered, the result line with its Batch count (late counts ignored, counted again when the Batch's papers change), closing (`src/ui/ruleSets/previewRun.ts`). |
| `worksheetPreview.test.ts` | The preview's "Worksheet" view puts every line where the real Worksheet does (each Working Space, cover page and Split Policy setting); Working Space labels; which Working Spaces flash; the switch-views note; which view a change affected; the narrow bar's counts and its no-paper, broken, reading and no-questions lines. |
| `summaries.test.ts` | Closed-section summaries, the caption under the picker (description or example Labels), Rule Set details rows, and field → section (`src/ui/ruleSets/summaries.ts`). |
