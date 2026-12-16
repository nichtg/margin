# ruleSets (ui)

Rule Set mode: edit a Rule Set's settings beside a live preview on the sample paper or the student's own.

| File | Purpose |
| --- | --- |
| `RuleSetMode.svelte` | Takes over the window: header (Cancel, Done), settings aside with "Skip to preview" first, preview; Sample paper / Your paper switch and picker. |
| `RuleFields.svelte` | Name and description, then the collapsible settings sections with closed-state summaries and "Needs a fix"; opens the first section that needs a fix. |
| `NameFields.svelte` | Name and description, above the sections. |
| `RulePreview.svelte` | Runs the rules on a paper in its own engine worker (debounced), draws pages, overlays and manual band handles. |
| `RuleSetSummary.svelte` | Read-only table of a Rule Set's rules (import dialog). |
| `HoverExample.svelte` | "?" named "Example: <setting>" that shows a label example mock-up: hover previews it, click or tap keeps it open, Escape or a press outside closes it. |
| `labelExamples.ts` | The mock-up images and captions (`docs/label-examples/`). |
| `preview.ts` | Pure: preview overlay boxes, readout ("Finds 5 questions · 7 sub-parts"), starting manual bands, band dragging. |
| `previewPapers.ts` | Pure: which Batch papers the preview can show, the one it starts on, picker groups by course code. |
| `summaries.ts` | Pure: section keys, closed-section summaries, a Rule Set's full term/value rows, field path → section. |
| `samplePaper.ts` | The built-in sample paper as a `PreviewPaper`, and as `samplePaperSource` for the Batch (`/app#sample`); fresh bytes per call. |
| `browserLibrary.ts` | The browser's Rule Set library on localStorage, or an in-memory store when blocked. |

`samplePaper.generated.ts` (generated, not listed above): the sample paper as base64. Regenerate with `npm run sample:paper` (`../../../scripts/samplePaper.ts`).

## Connects

- Opened by `../App.svelte` when `$menu.editing` is set; closing calls `menu.editorClosed(saved)`.
- Library logic in `../../ruleSets/`; validation errors map to sections via `summaries.ts`.
- `sections/` holds one component per settings section.

## Why and gotchas

- Sample paper inlined as base64: `fetch` is banned by the privacy test.
- Engine takes ownership of bytes sent: `samplePaperBytes()` decodes a fresh copy each call.
- Preview reloads only when the paper's `File` changes identity, not on each new workspace snapshot.
- pdf.js loads on the main thread only once Rule Set mode opens (dynamic import).
- A broken draft isn't run.
- Closed sections stay mounted (`hidden`), so typed text survives closing.
- Only the first section that needs a fix opens by itself, never every broken one; a name error opens nothing, since the name sits above the sections (`sectionFor` gives no section).
- Example pop-ups portal to the body with `position: fixed`, so the settings column's scrolling (and any container query or transform inside it) never clips them.
- "Skip to preview" focuses the preview `section` (`tabindex=-1`) rather than following the `#` link, so the address never changes.
- A PDF chosen only for the preview never joins the Batch.
- Scans excluded from preview even once hand-marked: no text to run rules on.
- Only `browserLibrary.ts` touches localStorage (privacy test allow-list).
- Picker: native `select` laid invisibly over a styled face, so system list and keyboard work.
- Preview outlines graphite, no fill: yellow is kept for the Editor's selected Question.
- Rule Set mode is created per edit (keyed on its id), so reading `editing` once is fine.
- Manual band handles: whole edge grabbable; keyboard step 0.5% of page height.
