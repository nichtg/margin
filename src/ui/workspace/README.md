# workspace (ui)

The tool's screens around the Workspace model: set-up, progress, batch list, page canvas, side panel, phone variants.

| File | Purpose |
| --- | --- |
| `TopBar.svelte` | Brand, rule set chip, Add PDFs, Download; phone Settings button. |
| `SetupCard.svelte` | The set-up card: rule set, Working Space, then the drop area, or the Batch list in its place once papers are added. |
| `DropZone.svelte` | Drop area with Choose files; one big button on phones. |
| `SetupBatch.svelte` | The set-up card's Batch list: paper count and a count per status, Add PDFs, one row per paper with Open or Check and ×, the re-run message; drops anywhere on the page add papers. |
| `DownloadBar.svelte` | The set-up card's Download with a count-only caption, pinned to the bottom of the viewport once papers are listed. |
| `BatchList.svelte` | Papers grouped by status, counts, download note. |
| `PaperPicker.svelte` | Phones: the batch list as one native select, plus settings summary. |
| `PageCanvas.svelte` | Middle canvas: Worksheet/Source PDF toggle, tools, zoom, shortcuts, status bar, failure card. |
| `PdfPages.svelte` | Draws a PDF's pages with pdf.js; optional overlay per page. |
| `SourcePages.svelte` | Reads a Batch source's bytes and draws it with `PdfPages`. |
| `PaperPanel.svelte` | Right panel: paper summary and batch settings, or the selected Question's panel. |
| `SettingsGroup.svelte` | Batch settings section in the right panel. |
| `SettingsSheet.svelte` | Phones: batch settings in a bottom sheet. |
| `RebuildStatus.svelte` | Fixed-height status line: what settings apply to, what is rebuilding. |
| `FailureCard.svelte` | A paper with no Worksheet: reason, fix, next steps. |
| `FileName.svelte` | File name truncated in the middle, end kept whole. |
| `RuleSetChip.svelte` | Rule set chip and its menu (pick, new, import, edit, duplicate, share, save, delete). |
| `ImportDialog.svelte` | Import a Rule Set from a Share Link or file; name clash choice. |
| `UndoToast.svelte` | "Removed" toast with Undo. |
| `ZipFailure.svelte` | ZIP failed: try again or download separately. |

## Connects

- Rendered by `../App.svelte` from `$workspace` and `$menu` (`../../workspace/`).
- Editor pieces from `../editor/`; dialogs from `../dialogs/`; words from `../../workspace/words.ts`.

## Why and gotchas

- One element with id `download-why` per screen (download bar on the set-up card, batch list, or panel when single); `aria-describedby` on Download needs it. Hidden phone panels keep it in the DOM.
- The set-up card stays the screen until the student presses Open or Check; nothing moves to the Editor on its own. Removing every paper is the only way back from the Editor.
- Set-up rows: the action column is a fixed width (104 px, 86 px below 600 px), so Open and Check line up whether or not a row has one. Names cut short with an ellipsis; the full name is in the title.
- Batch of one folds the batch list away; its pages fill the canvas.
- Phones: read-only preview at full height (page scrolls, not a box); toolbar tools hidden; Undo toast and ZIP bar docked above the canvas so they never cover an action.
- Toast and ZIP bar docked in the flow, never over content. Undo toast pauses its clock on hover or focus; polite status, not an alert.
- Failure card: an action with no handler isn't shown.
- `PdfPages` and `SourcePages` are keyed on their source: a new PDF remounts them. pdf.js gets a copy of the bytes (it takes ownership); loaded lazily.
- With an overlay, a page holds controls: `role=group`, not `img`.
- Canvas focusable so pages scroll from the keyboard (axe scrollable-region).
- Bits toolbar moves its one tab stop only on arrow keys; when that button is disabled or gone, the first focusable button becomes the tab stop.
- Shortcuts ignored while typing, in a dialog or menu, or with a modifier.
- Rebuilding greys rather than fades: nothing drops below text contrast.
- Panel boxes are solid: dashes mean Working Space.
- `FileName` uses non-breaking hyphens ("AY23‑24" stays whole); e2e regexes match them with `.`.
- Batch-list row buttons' names include the fix text: e2e card buttons need `exact: true`.
- Chip on phones: New and Edit disabled ("Needs a larger screen"); pick, import, share still work.
- `RebuildStatus` is two lines tall whatever it says, so controls below never move when a rebuild starts or ends.
- Remove opens the next paper down the list, else the one above; removing the last goes back to set-up.
