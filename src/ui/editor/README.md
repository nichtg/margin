# editor

The Editor on a Source PDF: Questions drawn over its pages, tools to move, split, promote and mark, and the selected Question's panel.

| File | Purpose |
| --- | --- |
| `editor.ts` | Helpers: overlay boxes, page range text, warnings, status line, zoom steps, tools, shortcut check, edge handles, nudges, split and mark points. All pure except the shortcut check, which looks for an open dialog in `document`. |
| `EditorCanvas.svelte` | Source PDF pages with Question buttons, Sub-part lines, skipped matches ("Make this a question"), Move/Split/Mark sliders. |
| `QuestionPanel.svelte` | Selected Question: name (editable when marked by hand), pages, warnings, Sub-part split switches, "Not a question". |
| `ToolButton.svelte` | Toolbar button with a Bits tooltip naming the tool and its shortcut key. |

## Connects

- Hosted by `../workspace/PageCanvas.svelte` (toolbar, zoom, tool state, shortcuts) and `../workspace/PaperPanel.svelte` (panel).
- Draws pages through `../workspace/SourcePages.svelte` → `PdfPages.svelte` with an `overlay` snippet.
- Edits made with `editQuestion`, `moveBoundary`, `splitQuestion`, `promoteCandidate`, `markQuestion`… in `App.svelte`, imported from engine files directly.

## Why and gotchas

- Never put `$state` proxies into edits: worker `postMessage` throws DataCloneError, shown as "Margin can't open this file". Helpers copy positions; canvas state is `$state.raw`.
- Overlay boxes are fractions of page height; positions are `{page, top}` in points.
- Only a Question's first region is tabbable; later pages reached through it.
- Handles: 24px bands (axe target size) with a 2px rule. Arrows move 8pt (about a line), Shift 80pt (a tenth of a page).
- A handle shows where it was dragged until the rebuilt Plan puts it there; a refused move snaps back.
- Mark line position kept through rebuilds, so marks follow each other down the paper.
- Mark questions tool only where Margin found no Questions.
- Elements with `data-keep-selection` don't clear the selection on canvas click.
- Bits tooltip content has no `role=tooltip`: e2e finds it by `[data-tooltip-content]`.
- Yellow `--highlight` marks only the selected Question. A merged Sub-part line is dashed (shares the Working Space before it).
- Name field of a hand-marked Question reads as the title until hovered or focused; a hidden copy sizes it to the name.
