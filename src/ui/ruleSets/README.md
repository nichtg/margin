# ruleSets (ui)

Rule Set Editor: edit a Rule Set's settings beside a live preview on the student's own papers.

| File | Purpose |
| --- | --- |
| `RuleSetMode.svelte` | Takes over the window: header (Cancel, Done), settings aside with "Skip to preview" first, preview; below 900px (`MEDIA.stackedRuleSetEditor`) the settings take the width over a bar of live counts with Preview, which opens the preview full screen on the view the last change affected, with "Settings" to return ("Skip to preview" opens it too); the "Choose a PDF to preview" empty state; Escape as Cancel; the "Discard your changes?" dialog; on a refused Done, shows the field to fix. |
| `PreviewPicker.svelte` | The paper to preview (Batch papers, grouped by course when there are many, plus a preview-only PDF) and "Choose a PDF…". |
| `NoQuestionsWarning.svelte` | Done's "N papers would find no questions" dialog: Save anyway or Keep editing. |
| `RuleFields.svelte` | Name and description, then the collapsible settings sections with closed-state summaries and "Needs a fix"; opens the first section that needs a fix, else the sections for how the editor opened (New: Question labels; own or a starter's copy: none); `showField` opens a field's section and focuses it. |
| `NameFields.svelte` | Name and description, above the sections. |
| `RulePreview.svelte` | Gives the draft and paper to a `PreviewRun`, with its own engine worker to build in, and shows what it gives back: draws pages, overlays and near-miss highlights, with a status bar under them; holds the zoom both views share; binds out the view shown, the view the last change affected and the narrow bar's counts; puts the Question Labels a one-tap fix or its Undo gives back in the draft, and moves focus to Undo and back. |
| `previewRun.ts` | Plain TypeScript, no Svelte or DOM: `PreviewRun` (a store, as `Workspace` is) takes the draft, its validation errors, the previewed paper and the Batch's papers, and gives the paper's bytes, the latest Plan with the Rule Set it was built with, what it waits for, the build error, the "Added …" lines for the paper, and the latest fix's result line with its Batch count. `addFix` and `undoFix` give back the new Question Labels; it doesn't own the draft. Owns reading the paper, the 250 ms wait (builds and Batch counts), ignoring late results, which errors still allow a preview, and the fix history. |
| `ZoneHandles.svelte` | One page's two manual Ignore Zone handles: drag, or arrow keys in 0.5% steps. |
| `fixHistory.ts` | Pure: the one-tap fix history for the editing session: recording a fix, the fix Undo may take back, the "Added …" lines for the shown paper, undoing, and the "Now finds" result line. |
| `PreviewZoom.svelte` | The Question Editor's `ZoomControl` in a toolbar of its own, with its "+" and "-" shortcuts; the control hides at `MEDIA.narrowEditor`. |
| `NearMisses.svelte` | Above the pages: what Margin nearly matched, one line per fix with its `Add “Qn N.” as a label` button, each pointing at its highlights ("Show it on the page" on narrow screens); fixed lines "Added …", the latest with what it finds now and Undo; "Check the question labels" or "Edit the pattern". |
| `WorksheetPages.svelte` | The preview's "Worksheet" view: source slices drawn where the Worksheet puts them, each Working Space outlined and labelled, changed ones flashing; only the last few source page images are kept. |
| `RuleSetSummary.svelte` | Read-only table of a Rule Set's rules (import dialog). |
| `HoverExample.svelte` | "?" named "Example: <setting>" that shows a label example mock-up: hover previews it, click or tap keeps it open, Escape or a press outside closes it. |
| `labelExamples.ts` | The mock-up images and captions (`docs/label-examples/`). |
| `preview.ts` | Pure: preview overlay boxes (Question and Sub-part marks from `../editor/editor.ts`, with each Question's "2 working spaces" count), readout ("Finds 5 questions · 7 sub-parts", "No questions found"), near-misses grouped by fix (`nearMissReport`) among fixed lines, their highlight boxes, applying a fix (`applyNearMissFix`), the result line's words (`fixResult`) and the Batch count after a fix (`batchFinding`, from `papersFindingNothing`), starting manual bands, band dragging. |
| `worksheetPreview.ts` | Pure: the "Worksheet" view's pages (the engine's own layout), the waiting words the status bar and narrow bar share (`PREVIEW_WAITING`), the "7 working spaces" readout, which Working Spaces changed, which view a change affected, the switch-views note, and the narrow bar's counts. |
| `summaries.ts` | Pure: section keys, closed-section summaries, a Rule Set's full term/value rows, field path → section. |
| `samplePaper.ts` | The built-in sample paper as `samplePaperSource`, added to the Batch by the landing page's "Try it with a sample paper" (`/app#sample`); fresh bytes per call. |
| `browserLibrary.ts` | The browser's Rule Set library on localStorage, or an in-memory store when blocked. |

`samplePaper.generated.ts` (generated, not listed above): the sample paper as base64. Regenerate with `npm run sample:paper` (`../../../scripts/samplePaper.ts`).

## Connects

- Opened by `../App.svelte` when `$menu.editing` is set. The menu owns the editing session: every draft change goes to `menu.updateDraft`, and Cancel, Escape, Discard changes, Keep editing and Done call the menu, which closes the editor.
- Library logic in `../../ruleSets/`; validation errors map to sections via `summaries.ts`.
- `sections/` holds one component per settings section.

## Why and gotchas

- Escape cancels only when nothing else took it: bits-ui dialogs and popovers `preventDefault` it on the document first, so the window listener sees `defaultPrevented`.
- Sample paper inlined as base64: `fetch` is banned by the privacy test.
- Engine takes ownership of bytes sent: `samplePaperBytes()` decodes a fresh copy each call.
- Preview reloads only when the paper's `File` changes identity, not on each new workspace snapshot.
- pdf.js loads on the main thread only once the Rule Set Editor opens (dynamic import).
- A broken draft isn't run, but a missing or taken name never stops the preview (the name doesn't change what's found), and a draft that still needs a label word previews as finding no Questions (`previewRun.ts` decides both, from the field of each error): without a word, any number starting a line would count, which Done never saves.
- A build or a Batch count is used only if its draft and paper are still the preview run's current ones (`#isCurrent`), so a late one never replaces a newer one. A count must also be of the Batch's current papers: when they change, it counts again without building the preview again. After a failed build the last good Plan for that paper stays, and the next good build or a change of paper clears the error. "Couldn’t show …" is separate: `RulePreview.svelte` keeps it until the paper changes, and shows it before a build error.
- Give `PreviewRun` plain snapshots, never `$state` proxies, which can't be sent to the worker. It tells a changed draft by the snapshot's identity, so pass the same snapshot while nothing changed.
- Field errors and "Needs a fix" show only for the name or the sections the student has left (`focusout`, keyed by `data-place`), or for all of them once Done was pressed (`shownErrors`). Done is never disabled: it refuses, and `RuleSetMode` calls `RuleFields.showField` on the menu's `fix`, which opens that field's section, opens the "Advanced pattern" disclosure when the pattern is the problem, and focuses the field marked `data-field`.
- Closed sections stay mounted (`hidden`), so typed text survives closing.
- Only the first section that needs a fix opens by itself, when the editor opens or Done refuses, never every broken one and never as the student leaves fields; a name error opens nothing, since the name sits above the sections (`sectionFor` gives no section).
- Field paths are one typed set, `RuleSetField` (`../../ruleSets/validate.ts`): validation errors, the menu's `fix`, `data-field`, the near-miss links and the fields the preview runs without all use it.
- Example pop-ups portal to the body with `position: fixed`, so the settings column's scrolling (and any container query or transform inside it) never clips them. They sit beside their "?", or below it, or above when there's no room below, and never over it, so a second tap on the "?" can close them; when neither side is tall enough (a phone on its side) they take the roomier one and scroll. They are placed again once the image has loaded, because it changes their height.
- "Skip to preview" focuses the preview `section` (`tabindex=-1`) rather than following the `#` link, so the address never changes.
- A PDF chosen only for the preview never joins the Batch. It is the `PreviewPaper` with `id: null`; the picker keys it apart from Batch ids (`paperKey`). It and the previewed paper live in the menu's editing session, because Done checks the preview-only PDF too and Keep editing switches the preview.
- No sample paper in the preview: a Rule Set is for the student's own course, so the preview checks only their papers. A PDF is never needed to save.
- A Question's count is of `workingSpacePieces` (imported by path, PDF-free), so it follows the Split Policy. It sits on the bottom edge of the Question's last region, where the Question ends, half outside it so it doesn't cover the paper's text.
- Scans excluded from preview even once hand-marked: no text to run rules on.
- Only `browserLibrary.ts` touches localStorage (privacy test allow-list).
- Picker: native `select` laid invisibly over a styled face, so system list and keyboard work. The face is flat, as a field; "Choose a PDF…" beside it is a button, so it keeps the raised edge.
- Preview toolbar when stacked (below 56.25rem): two full-width rows, Settings, picker and choose-a-PDF, then the view switch in equal halves, all one height with the same border, corner and pressed-paper edge (the picker too, only here). The order in the DOM changes with the width (`stacked`, from `RuleSetMode`), because Tab must follow what is seen and the desktop order differs. “Choose a PDF…” shows only its icon there; its words stay as its name. Up to 40rem each half of the switch is 44px tall inside the 44px switch, so the selected half's Raised Sheet is drawn by `::before`, inset from the touch target.
- Pages, zoom, Question and Sub-part marks and the status bar are the Question Editor's, through shared classes in `app.css` (see `../README.md`): change them there. Ignore Zones, the End Marker, the count and near-misses are this preview's own. Yellow is kept for the Question Editor's selected Question, and for near-miss highlights, which cover only a label's text.
- Near-misses are grouped by the engine's `LabelFix` (the label word and symbol to add), so a one-tap fix applies one group's fix. Groups follow page order because the engine lists near-misses in reading order. Only fixable groups are listed; with an advanced pattern nothing is fixable, so the first near-miss is named instead.
- A fix only edits the draft, so Done saves it like any other change. The fix history (paper, form, Question labels before and after) lives in `PreviewRun` for the editing session, with its rules in `fixHistory.ts`: Undo restores the latest fix's "before" and is offered only on its paper while Question labels still match its "after", so a later hand edit is never undone. Undoing makes the fix before it the latest, as in the prototype. A group whose fix the draft already has is hidden, so the line goes at once instead of waiting for the rebuild; "Now finds" waits for a Plan built from the current draft. The headline is hidden while a result line shows. The Batch count builds every Batch paper (not a preview-only PDF) with the draft in the preview's worker.
- "Check the question labels" and "Edit the pattern" call `RuleFields.showField` with the field's path, which opens the section (and the Advanced pattern disclosure) and focuses the field.
- The Rule Set Editor is created per edit (keyed on its id), so it reads the opening draft from `editing` once.
- The "Worksheet" view uses `engine/worksheetLayout.ts`, the layout the real Worksheet is drawn from, so the two can't disagree. It draws slices of the pdf.js page images, not the built Worksheet PDF, so labels and flashes know each Working Space.
- The preview always builds with blank Style (`optionsFrom`): Style is chosen per Batch, and the status bar says so in the Worksheet view. That hint sits outside the `role=status` line, so screen readers hear only the line that changes.
- The switch-views note compares what each view shows before and after a build, so it appears only when the change shows only in the hidden view. Changing paper resets it.
- The view switch is the Question Editor's `.view-switch` (in `app.css`, shared so the two change together). Flashes run only under `prefers-reduced-motion: no-preference`.
- Manual band handles: whole edge grabbable; keyboard step 0.5% of page height.
