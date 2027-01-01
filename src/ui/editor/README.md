# editor

The Question Editor on a Source PDF: Questions drawn over its pages, tools to move, promote and mark, and the selected Question's panel with its Question toolbar.

| File | Purpose |
| --- | --- |
| `editor.ts` | Helpers: overlay boxes, page range text, warnings, status line, zoom steps and keys (`zoomByKey`), tools, the Question toolbar's keys and its shape (`QuestionToolbar`, shared by panel and dock), Sub-part actions (`subPartActions`: boundaries, Split and Merge), shortcut checks (single keys and Ctrl/⌘+Z), edge handles and their chips (`questionEdges`; an end sits after the "Not a question"s that run on from it), the chip while an end is dragged past the next Question (`removingSides`: "Removes Q7", from the Workspace's `previewMove`) and the words once it is (`removedNotice`), mark points, the mark line's chip (`markSides`, from the Workspace's `previewMark`), `scrollToEdge` and `focusEdge`. All pure except the shortcut check, which looks for an open dialog in `document`, and those two. |
| `EditorCanvas.svelte` | Source PDF pages with Question buttons, Sub-part lines, skipped matches ("Make this a question"), a struck-through strip for each "Not a question", Move/Mark sliders; both carry the same edge chip (the side being made full strength, the other faded); the "Removed Q7 as a question." note under the end line's chip after a join. |
| `QuestionPanel.svelte` | Selected Question: header with name (editable when marked by hand), pages, Undo and the ⋯ menu; warnings; the Question toolbar as one segmented strip (Move M, Split S, Merge); a switch per Sub-part boundary; "Make it a question again". |
| `QuestionDock.svelte` | Phones: the Question toolbar docked at the bottom. The selected Question's name and Sub-part count open its Sub-part list (with Previous and Next question), beside Undo and the ⋯ menu; the same segmented Move, Split, Merge strip; Move opens Earlier and Later; "Make it a question again" with Undo; Looks right on a paper that needs a check (the paper panel is hidden on phones). |
| `QuestionMenu.svelte` | The ⋯ menu ("More question actions", a Bits dropdown menu) holding "Not a question", shared by panel and dock. |
| `EdgeSteps.svelte` | Earlier and Later for where a Question starts and ends, one block per tap. In the dock, and in the panel while Move is on. |
| `ZoomControl.svelte` | Zoom out, the percentage and Zoom in, for a Bits toolbar; shared with the Rule Set Editor's preview. |
| `tabStop.ts` | `keepTabStop`: gives a Bits toolbar a tab stop again when the button holding it is disabled or gone. |
| `ToolButton.svelte` | Icon toolbar button (zoom) with a Bits tooltip naming it and its shortcut key. |

## Connects

- Hosted by `../workspace/PageCanvas.svelte` (toolbar, zoom, tool state, shortcuts) and `../workspace/PaperPanel.svelte` (panel).
- Draws pages through `../workspace/SourcePages.svelte` → `PdfPages.svelte` with an `overlay` snippet.
- Canvas, edge chips, mark line, panel and dock all draw `currentPlan` from `$workspace`: the open paper's Plan with its newest edits, so a change shows before the rebuild finishes.
- Marks go to `workspace.mark`, which decides between a Question and a Sub-part; dragged, nudged and stepped edges to `workspace.moveEdge`, `nudgeEdge` and `stepEdge`; skipped matches to `promote`; "Not a question", "Make it a question again", Split and Merge to `changeQuestion`; names to `rename`. `App.svelte` only passes them on: nothing in the UI works out edits.

## Why and gotchas

- Never put `$state` proxies into edits: worker `postMessage` throws DataCloneError, shown as "Margin can't open this file". Helpers copy positions; canvas state is `$state.raw`.
- Overlay boxes are fractions of page height; positions are `{page, top}` in points.
- Only a Question's first region is tabbable; later pages reached through it.
- Handles: 24px bands (axe target size) with a 2px rule. Arrows move 8pt (about a line), Shift 80pt (a tenth of a page).
- A handle shows where it was dragged until the changed Questions put it there; a refused move snaps back. One moved with the arrow keys stays where they put it, also in blank space (`placedEdges` from `$workspace`), and keeps the focus when it crosses to another page (`focusEdge`).
- Dropping an end past the next Question joins it (see the engine README); while dragging there the chip reads "Q6 ends · Removes Q7". After a join `App.svelte` shows "Removed Q7 as a question." (`joinNotice`) for a few seconds, as a note under the end line's chip, on the right where a page's text rarely reaches; a hidden `role=status` that is always on the page reads it out. Undo, another paper, Question or tool clears it. Earlier, Later and arrow nudges go through the same engine move, so they join too.
- Queries that templates call (`previewMark`, `previewMove`, `canStep`) ask the Workspace, which isn't Svelte state. `App.svelte` makes `previewMark` and `previewMove` again whenever `$workspace` changes. `canStep` stays the same function; Earlier and Later ask it again because the Question toolbar that carries it is made again whenever `$workspace` changes.
- Mark line position kept through rebuilds, so marks follow each other down the paper.
- Mark questions on every paper Margin can edit, also where it found Questions; Q or its button turns it on and off, switching to Source PDF; while it is on the button reads Done with a tick (named "Done marking questions"), and Escape also leaves it once nothing is selected. A mark inside a Question Margin found cuts it (`splitQuestion`): the upper part keeps its label, and the parts cut from it are named in page order from its label and a letter, "Q3(a)", "Q3(b)"… (`placeQuestions` names them on every build, so a later cut above an earlier one letters them again). A cut part keeps its found Sub-parts, but can't be renamed or take hand-marked Sub-parts. Starts go away with "Not a question" or Undo.
- Earlier and Later step an edge one block (`stepBoundary`); a step that would be refused from the current Questions, or would leave them as they are, is disabled (`workspace.canStep`). Every tool stays on while the paper rebuilds, since each change starts from the current Questions; only Looks right waits for the rebuild. Each step scrolls the moved edge once to the middle of the screen (`scrollToEdge`, called by `App.svelte`), so it stays clear of the top bar and the dock. Nothing else scrolls to an edge: not the rebuild, a drag, a nudge or Undo.
- An edge's chip names both sides that exist, "Q4 ends · Q5 starts", the selected Question's side in full ink; above the first Question only "Q1 starts", below the last only "Q5 ends". Its slider is named from the selected Question's side first ("End of Q4, start of Q5"). Words in `EDGE_WORDS`.
- Dragging an edge is for fine pointers only: a touch on a handle scrolls the page instead.
- The dock's tools show only with the Source PDF (`QuestionToolbar.toolsHidden`, set in `App.svelte`: a narrow Question Editor showing the Worksheet). `QuestionDock` then draws nothing, or only the check with Looks right, but stays mounted, so the Sub-part list comes back as it was; the selected Question and Move live above it. While hidden, M, S and Escape do nothing and a tap on the Worksheet keeps the selection (`keepSelection` in `PageCanvas`): a Question can't be changed or lost out of sight. The side panel on wider screens is never hidden this way.
- The Question Editor stays mounted, hidden, behind the Rule Set Editor, so M, S and Ctrl/⌘+Z are ignored while a Rule Set is being edited (`QuestionToolbar.behindRuleSetEditor`, and the undo listener in `App.svelte`). `QuestionPanel` must not check its own visibility instead: with the docked toolbar the panel is hidden too, yet its listener is the only one for M and S.
- The dock's Sub-part list starts closed below 600px wide and open from 600px; the width is read once, when the dock first shows.
- Split and Merge only set whether a Question's Sub-parts share Working Space (`subPartSplits`); they never add, remove or join Questions. Undo is disabled until the panel is given `onundo` (only while the open paper has a change to undo). Ctrl/⌘+Z (`isUndoShortcut`) undoes the open paper's last change from `App.svelte`, but only when no removal is waiting: then `UndoToast` takes it.
- Shortcut labels (`kbd`) hide under `(hover: none) and (pointer: coarse)`, not by width; `aria-keyshortcuts` stays. A scoped `kbd` style needs its own copy of that rule, since it outranks the global one in `app.css`.
- A "Not a question" is drawn as a 24px strip where it starts, its name struck through; selecting it shows "Make it a question again".
- Elements with `data-keep-selection` don't clear the selection on canvas click.
- Bits tooltip content has no `role=tooltip`: e2e finds it by `[data-tooltip-content]`.
- Yellow `--highlight` marks only the selected Question. A merged Sub-part line is dashed (shares the Working Space before it).
- Name field of a hand-marked Question reads as the title until hovered or focused; a hidden copy sizes it to the name. After a change the field takes the Question's name again, since a refused name (an empty one, say) redraws nothing.
