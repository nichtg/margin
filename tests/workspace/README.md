# workspace

Workspace model tests: the Batch, statuses, edits and rebuilds, the Rule Set menu, Share Link and sample-paper arrival.

| File | Checks |
| --- | --- |
| `workspace.test.ts` | The Workspace model: progress, cancel, selection, statuses, groups, remove/Undo, settings rebuilds, settings changed against the Rule Set's defaults (follow or keep, Reset, new Batch), edits during rebuilds, re-run, hand-marks, Question Editor Undo per paper, Looks right, download. |
| `questionChanges.test.ts` | Changing Questions through the Workspace before the paper's rebuild finishes, on Plans with a real layout: quick marks (no overlaps, no duplicates, no empty Questions, Sub-parts kept), Undo one at a time, another paper rebuilding, the last build's edits, and what a mark would end and start; quick moves and steps against the same ones made with every rebuild finished, whether a further step is allowed, refused moves (also ones that change nothing visible), arrow-key presses adding up across blank space and pages, and which Questions a move removes; skipped matches made Questions and selected, names, "Not a question", Split and Merge, and the ones refused. |
| `edgePositions.test.ts` | Nudging a position up or down, across a page break and never off the paper. |
| `ruleSetMenu.test.ts` | Rule set menu: choosing, import dialog, edit (Done saves a one-tap near-miss fix), a starter's copy and New held in the session until Done, Done (refuses an incomplete draft and points at the first field to fix; checks the Batch and the preview-only PDF on PDF fixtures and warns; Save anyway, Keep editing), duplicate (a starter copy chosen without a re-run), delete, share, last-used. |
| `previewPapers.test.ts` | Which papers the preview can show, start paper, picker groups. |
| `shareLinkArrival.test.ts` | Opening with a Share Link; forwarding from the landing page. |
| `sampleArrival.test.ts` | Opening the tool at the sample address asks for the sample paper once and clears it; never taken for a Share Link. |
