# ui

Svelte 5 components and styles for the landing page and the tool.

| File | Purpose |
| --- | --- |
| `App.svelte` | The tool: builds the Workspace and rule set menu, wires worker and downloads, lays out top bar, batch list, canvas, panel; the Rule Set Editor over it. Holds the note naming Questions a boundary move removed, for a few seconds. |
| `app.css` | Design tokens and global classes (buttons, form controls, dots, pages and the marks on them, status bar, dialogs, sheets, tooltips, reveal). |
| `breakpoints.ts` | `MEDIA`: every width the tool's layout changes at, and the landing page's for scripts, by name. |
| `BatchSettings.svelte` | Working Space amount, style, keep-cover-page switch; selected options in pale ribbon; the changed-for-this-batch note when given `changed`. Used in the set-up card, side panel and phone sheet. |
| `BatchChangeNote.svelte` | "Changed for this batch · Reset" under a Batch setting that differs from the Rule Set's default. |
| `WorkingSpaceKeys.svelte` | "Space under each question or sub-part": the four Working Space keys. Shared by `BatchSettings` and the Rule Set Editor's Worksheet defaults. |
| `FrontMatterSwitch.svelte` | "Keep the cover page" switch row (whether the Worksheet keeps the Front Matter) with its help line. Shared like `WorkingSpaceKeys`. |
| `Icon.svelte` | Inline stroke icon set; `IconName` type. Decorative: label the control holding one. |
| `PrivacyNote.svelte` | The privacy line where files are handed over. |
| `pageImages.ts` | Page images for every page preview: `drawPage` (one pdf.js page into a canvas), `drawWhileNearScreen` (draw a canvas when it comes near, empty it when it leaves) and `recentPageImages` (the last few pages as images to cut slices from). |
| `files.ts` | `download` (save bytes as a file), `takeFiles` (file input change). |
| `workingSpaceChoices.ts` | Working Space amounts and styles as the student sees them; one-line settings summary. |

## Folders

| Folder | Holds |
| --- | --- |
| `workspace/` | Tool screens: top bar, set-up, batch list, canvas, panels, cards, toasts. |
| `editor/` | Question Editor on the Source PDF: overlays, handles, tools, question panel. |
| `ruleSets/` | Rule Set Editor: fields, preview, sample paper, library storage. |
| `dialogs/` | Shared confirm dialog and phone bottom sheet. |
| `landing/` | Landing page and its synthetic paper. |

## Connects

- State from `../workspace/` (`$workspace`, `$menu`); builds through `../worker/`.
- Imports engine types, and PDF-free engine files by path; never `../engine` index (bundle size; lint enforces it).

## Why and gotchas

- Working Space words live in `../ruleSets/workingSpaceWords.ts`; its key order is the order on screen (¼ page, ½ page, 1 page, 2 pages). "1 page" stores `page`, "2 pages" stores `full`: only the words changed, never the stored values.
- `.keys` / `.key` (choice keys) are global in `app.css`, so every settings surface shares one look: selected is pale ribbon (`--selected`) in a Graphite outline, 2px lower. In the Rule Set Editor only Done and the cover-page switch are black-filled (`tests/ui/visualSystem.test.ts`).
- `.view-switch` (both editors' toolbars) shares its rules with `.f-seg` (Auto / Manual), but fits each option to its label: equal widths left a large empty space around "Worksheet" (the stacked Rule Set Editor's preview, where the switch has its own full-width row, uses equal halves). Selected is read from `aria-pressed`, so there is no class to keep in step. The landing page's switch is its own, in `AnnotatedPage.svelte`.
- `.page-scroller`, `.page-column`, `.pdf-page`, `.question-mark`, `.sub-part-mark`, `.mark-tag` and `.status-bar` are shared by the Question Editor and the Rule Set Editor's preview, so the two can't drift apart. A component adds only what is its own (a selected Question, the Working Space count).
- Every page image is 1472px wide, twice the 736px page column (`--page-width`; keep `PAGE_WIDTH_PX` in `pageImages.ts` in step), whatever the PDF's page size: sharp at a device pixel ratio of 2 at 100%, and up to 200% zoom on an ordinary screen. Pages are drawn only within a screen of the viewport and emptied beyond it, so a long paper stays light. `rootMargin` can't see past a nested scroller, hence `scrollMargin` too; a browser without it draws a page as it appears.
- Tokens only: components never hard-code colours (`tests/ui/visualSystem.test.ts` fails). New colour → token in `app.css`.
- `:hover` only inside `@media (hover: hover)`; tapped controls on phones don't stay highlighted.
- Never `outline: none`; no `@font-face` or `@import`: system fonts only.
- Plain `<button>` is the soft secondary button; `.btn` is primary, on Soft Ink (`--btn-*` tokens alias `--ink-2`, `--accent-ink`, `--ink`), never Bound Black (`--accent`). `button.danger` is a destructive button at Cancel's weight: solid Danger Wash with Danger Rust text.
- Calm, flat depth: buttons and the rule set chip rest on a 2px pressed-paper edge (`--press-edge`; Notebook Ink under `.btn`, rust under `button.danger`), never an elevation. Elevation (`--e2`) shows only on hover.
- Breakpoints live in `breakpoints.ts` (`MEDIA`): Phone = `(max-width: 40rem)`; small screen = `(width < 37.5rem)` (600px) and its opposite `(width >= 37.5rem)`; narrow landing = `(max-width: 52rem)` (landing page only: the hero's picture, feature list and single flip; the tool never uses it); narrow Question Editor = `(max-width: 56.25rem)` (one column with the docked Question toolbar, phones and portrait tablets); stacked Rule Set Editor = `(width < 56.25rem)` (settings full width with the preview behind Preview; 900px itself stays side by side, unlike the Question Editor); toast beside the card = `(min-width: 90rem)` (room for the set-up card's Undo toast left of the card). CSS can't import, so stylesheets spell the same queries out and `tests/ui/visualSystem.test.ts` fails on any other width in the tool's. JS `MediaQuery` only where CSS can't do it, always from `MEDIA`, on the landing page too. Every phone-visible control ≥ 44px (e2e sweep fails otherwise).
- Touch screens hide tooltips: anything a tooltip says must also be visible text.
- Bits UI portals dialogs, menus, tooltips: their classes are global in `app.css`. Don't name a component class `.sheet` etc.; the global rule still applies.
- axe flags contrast even on `aria-hidden` text: dim with `--muted`, never `opacity`.
- Text drawn by CSS (`content`) gets empty alternative text (`content: '·' / ''`), so screen readers hear the same words as on screen.
- Display serifs default to old-style figures; the `font` shorthand resets `font-variant`, so it is set everywhere.
- The Batch lives only in this page: `beforeunload` asks whenever it has a paper. Opening the Question Editor pushes one history entry; the browser's Back pushes it again and asks "Start over?". Leaving the Question Editor any other way (Clear and go back, or removing every paper) drops the entry with `history.back()`, so the next Back leaves the tool. After Clear and go back, focus lands on Choose PDFs.
- A `.svelte` file imported from `.ts` needs a `<script lang="ts">` block, or svelte-check fails with "implicitly has an 'any' type".
- Files are LF; Python's default text mode on Windows writes CRLF.
- `takeFiles` clears the input, so choosing the same file again fires another change.
- Privacy line is true only while PDFs are processed in the browser; change it if that ever changes.
- `--muted` passes 4.5:1 on every surface, `--sunken` included. Unlabelled control edges (off switch) use `--control`, 3:1. Off switch is a light track, never reading as disabled.
- App shell: one row that fills the window, so the canvas scrolls inside it and the page never does (phones excepted).
