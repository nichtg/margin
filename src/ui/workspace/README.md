# workspace (ui)

The tool's screens around the Workspace model: set-up (with its Batch list and the card's foot), batch list, page canvas, side panel, phone variants.

| File | Purpose |
| --- | --- |
| `TopBar.svelte` | Brand, Add PDFs, Download; phone Settings button. No rule set control: that lives in Batch settings. |
| `SetupCard.svelte` | The set-up card: Rule Set picker with its caption and "Edit rule set", settings tiles that open the settings in place (Done at the bottom), then the drop area, or the Batch list in its place once papers are added, and the foot (Download) last. |
| `SettingsTiles.svelte` | Working space, Style (with swatch) and Cover page tiles, “· changed” on a setting changed for this Batch; one button that opens the settings. |
| `DropZone.svelte` | Drop area on the paper of the chosen Style; Choose PDFs (Ctrl/⌘+U), PDFs only; `focusChoose` focuses Choose PDFs when it shows. |
| `SetupBatch.svelte` | The set-up card's Batch list: paper count and a count per status, Add PDFs, one row per paper with Open or Check and ×, the re-run message; drops anywhere on the page add papers. |
| `DownloadBar.svelte` | The set-up card's foot: Download with a count-only caption, inside the card under the Batch list, shown once papers are listed; sticks to the screen's bottom only while the card is taller than the screen. Holds the Undo toast. |
| `BatchList.svelte` | Papers grouped by status, counts, download note. |
| `PaperPicker.svelte` | Narrow Question Editor: the Batch list you can collapse: one button names the open paper and the counts, and opens the list of papers; plus settings summary. |
| `PageCanvas.svelte` | Middle canvas: Worksheet/Source PDF toggle (Worksheet unavailable, not chosen, with a reason, while there is none), Mark questions on every editable paper (Done, in the main button style, while marking; its colours never fade, so a fading dark Done can't pass for Done coming back), zoom, shortcuts, status bar, failure card. The tool (select, move, mark) is bound from `App.svelte`, so the Question toolbar's Move can press it. The Source PDF shows the current Questions (`currentPlan`); the Worksheet view the last built Worksheet, dimmed while it rebuilds. |
| `PdfPages.svelte` | Draws a PDF's pages with pdf.js; optional overlay per page. |
| `SourcePages.svelte` | Reads a Batch source's bytes and draws it with `PdfPages`. |
| `PaperPanel.svelte` | Right panel: paper summary, or the selected Question's panel, with Batch settings (and its rule set control) below either; "Looks right" on a paper that needs a check and has a Worksheet. |
| `SettingsGroup.svelte` | Batch settings section in the right panel: the rule set chip first, then the same controls as the setup card. |
| `SettingsSheet.svelte` | Narrow Question Editor: Batch settings (rule set chip included) in a bottom sheet. Closes when the chip opens Rule Set Editor or a dialog. |
| `RebuildStatus.svelte` | Fixed-height status line: what settings apply to, what is rebuilding. |
| `FailureCard.svelte` | A paper with no Worksheet: reason, fix, next steps. |
| `FileName.svelte` | File name truncated in the middle, end kept whole; a last word over 24 characters (or a name with no spaces) is not kept whole, so the name ends in an ellipsis. |
| `RuleSetChip.svelte` | Rule set chip (top bar) or picker (set-up card) and its menu (pick, new, import, edit, duplicate, share, save, delete); a bottom sheet below 600px. |
| `ImportDialog.svelte` | Import a Rule Set from a Share Link or file; name clash choice. |
| `UndoToast.svelte` | "Removed" toast with Undo; Ctrl/⌘+Z does the same while it is on screen (not behind the Rule Set Editor). |
| `ZipFailure.svelte` | ZIP failed: try again or download separately. |

## Connects

- Rendered by `../App.svelte` from `$workspace` and `$menu` (`../../workspace/`).
- Question Editor pieces from `../editor/`; dialogs from `../dialogs/`; words from `../../workspace/words.ts`.

## Why and gotchas

- One element with id `download-why` per screen (the set-up card's foot, batch list, or panel when single); `aria-describedby` on Download needs it. Hidden phone panels keep it in the DOM.
- The set-up card stays the screen until the student presses Open or Check; nothing moves to the Question Editor on its own. Removing every paper is the only way back from the Question Editor.
- Set-up rows: the action column is a fixed width (104 px, 86 px below 600 px), so Open and Check line up whether or not a row has one. Names cut short with an ellipsis; the full name is in the title.
- Batch of one folds the batch list away; its pages fill the canvas.
- Narrow Question Editor (`MEDIA.narrowEditor`, phones and portrait tablets): one column: the collapsible Batch list, the preview at full height (page scrolls, not a box) with Worksheet / Source PDF, and the Question toolbar (`../editor/QuestionDock.svelte`) fixed to the bottom with the Source PDF only (beside the Worksheet just the check and Looks right, if the paper needs one); the page is padded by the dock's height, 0 when it is gone, and a short paper's page area still fills the screen. Zoom is hidden; Mark questions is hidden on phones only (marking by hand needs at least a tablet). Undo toast and ZIP bar docked above the canvas so they never cover an action.
- Question Editor: toast, ZIP bar and the re-run message (from a Rule Set change in Batch settings) docked in the flow, never over content. Set-up card: the Undo toast never covers the foot (Download and its caption): bottom-left of the screen beside the card from 90rem wide, else just above the foot (full width on phones); with no papers left it sits bottom-left of the viewport.
- Set-up card's foot is `position: sticky` inside the card, so the box that scrolls must have no bottom padding (it would hold the foot above the screen's bottom): the space under the card is its margin. Below 40rem the page scrolls, not `.setup`. Undo toast pauses its clock on hover or focus; polite status, not an alert. Its Ctrl/⌘+Z is ignored while typing.
- After × on the set-up card, focus moves to the next row's name (or the Batch heading if none follows), never to another ×, so a second Enter can't remove another paper.
- Failure card: an action with no handler isn't shown.
- `PdfPages` and `SourcePages` are keyed on their source: a new PDF remounts them. pdf.js gets a copy of the bytes (it takes ownership); loaded lazily.
- With an overlay, a page holds controls: `role=group`, not `img`.
- `PageCanvas` stays mounted, hidden, behind the Rule Set Editor, so its window shortcuts run only while its toolbar is on screen; otherwise it would take the preview's "+" and "-".
- Canvas focusable so pages scroll from the keyboard (axe scrollable-region).
- Bits toolbar moves its one tab stop only on arrow keys; when that button is disabled or gone, the first focusable button becomes the tab stop.
- Shortcuts ignored while typing, in a dialog or menu, or with a modifier.
- Rebuilding greys rather than fades: nothing drops below text contrast.
- Panel boxes are solid: dashes mean Working Space.
- `FileName` uses non-breaking hyphens ("AY23‑24" stays whole); e2e regexes match them with `.`.
- Batch-list row buttons' names include the fix text: e2e card buttons need `exact: true`.
- Chip on phones: every item works, New and Edit included; the Rule Set Editor stacks on narrow screens. The set-up card shows "Edit rule set" on phones too.
- Rule set menu below 600px: Bits `ContentStatic` (no floating position) styled as a fixed bottom sheet, with its own scrim. Starters have no Delete.
- Ctrl/⌘+U opens the file picker only while the drop area is visible (the Rule Set Editor hides it). Shortcut labels carry `.kbd-hint`, hidden under `(hover: none) and (pointer: coarse)`; `aria-keyshortcuts` stays.
- `.btn` labels with a `kbd` keep label and key in one span, so the button has one text item.
- `RebuildStatus` is two lines tall whatever it says, so controls below never move when a rebuild starts or ends.
- Remove opens the next paper down the list, else the one above; removing the last goes back to set-up.
