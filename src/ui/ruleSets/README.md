# ruleSets (ui)

Rule Set Editor: edit a Rule Set's settings beside a live preview on the student's own papers.

| File | Purpose |
| --- | --- |
| `RuleSetMode.svelte` | Takes over the window: header (Cancel, Done), settings aside, preview; paper picker (Batch papers plus a preview-only PDF) and the "Choose a PDF to preview" empty state; Escape as Cancel; the "Discard your changes?" dialog. |
| `RuleFields.svelte` | Collapsible settings sections with closed-state summaries and "Needs a fix". |
| `RulePreview.svelte` | Runs the rules on a paper in its own engine worker (debounced), draws pages, overlays and manual band handles. |
| `RuleSetSummary.svelte` | Read-only table of a Rule Set's rules (import dialog). |
| `HoverExample.svelte` | "?" that shows a label example mock-up on hover or focus. |
| `labelExamples.ts` | The mock-up images and captions (`docs/label-examples/`). |
| `preview.ts` | Pure: preview overlay boxes and question tags ("Question 2 · 2 working spaces"), readout ("Finds 5 questions · 7 sub-parts"), starting manual bands, band dragging. |
| `previewPapers.ts` | Pure: which Batch papers the preview can show, the preview-only PDF added after them, the one it starts on, picker groups by course code. |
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
- A broken draft isn't run.
- Closed sections stay mounted (`hidden`), so typed text survives closing.
- A PDF chosen only for the preview never joins the Batch. It is the `PreviewPaper` with `id: null`; the picker keys it apart from Batch ids.
- No sample paper in the preview: a Rule Set is for the student's own course, so the preview checks only their papers. A PDF is never needed to save.
- A question tag counts `workingSpacePieces` (imported by path, PDF-free), so it follows the Split Policy.
- Scans excluded from preview even once hand-marked: no text to run rules on.
- Only `browserLibrary.ts` touches localStorage (privacy test allow-list).
- Picker: native `select` laid invisibly over a styled face, so system list and keyboard work.
- Preview outlines graphite, no fill: yellow is kept for the Question Editor's selected Question.
- The Rule Set Editor is created per edit (keyed on its id), so it reads the opening draft from `editing` once.
- Manual band handles: whole edge grabbable; keyboard step 0.5% of page height.
