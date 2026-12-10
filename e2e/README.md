# e2e

Browser journeys (Playwright, Chromium) against the built site served by `vite preview`. One file per journey: what a student does end to end, and what it checks.

| File | Journey: the student… | Checks |
| --- | --- | --- |
| `singlePaper.spec.ts` | 1: opens the settings tiles, picks Own page, drops one paper, downloads its Worksheet, then picks ¼ page in the panel and downloads again. | Set-up copy, privacy line, batch of one folds the list, Worksheet file name and text per page before and after the rebuild; axe. |
| `mixedBatch.spec.ts` | 2: drops six papers of every kind; removes one with Undo; adds an unlocked copy; downloads the ZIP; makes a new rule set for a paper with no Questions. | Statuses, counts, groups, failure cards, Undo, ZIP contents (jszip), preview picker lists only readable papers, re-run on Done. |
| `shareLink.spec.ts` | 3: opens a Share Link on the landing page, saves the shared Rule Set, duplicates it, edits the copy in Rule Set mode, previews on the sample paper and a chosen PDF, draws Ignore Zones, deletes, imports. | Forwarding to `/app`, import dialog, live preview readout, manual bands by keyboard and drag, Cancel keeps nothing, Delete asks with Cancel focused, its destructive button at Cancel's weight on solid Danger Wash. |
| `editor.spec.ts` | 4: moves a boundary (drag and keyboard), makes a skipped label match a Question, merges and splits Sub-parts (Merge, S, one boundary), marks one "Not a question" and makes it a question again. Then, on a touch tablet, looks for shortcut labels. | Rebuilt Worksheet lines and pages after each edit; Question toolbar names, shortcuts, Split and Merge never change the Question count; struck-through strip; no rule set control in the top bar; one tab stop; zoom and Escape; leave-page warning after edits; no shortcut labels under touch emulation; axe. |
| `leaving.spec.ts` | Presses the browser's Back in the Editor, keeps working, edits, presses Back again and clears the Batch; reloads with and without a Batch. | "Start over?" with the paper count, "and your edits" only after an edit, Keep working focused and Esc keeps the Editor, Clear and go back shows the empty card, the address stays `/app`; the before-unload warning only with a paper in the Batch; axe. |
| `handMarking.spec.ts` | 5: drops a scan beside a readable paper, marks two Questions by hand (click, then keyboard), turns Mark questions off with Q, renames one, undoes twice (Ctrl/⌘+Z, then Undo), presses Looks right, downloads both. Then removes a paper in the Editor and presses Ctrl/⌘+Z twice. | Marked scan stays Needs a check until Looks right, Question buttons appear, rename and come undone, ZIP holds both Worksheets; Ctrl/⌘+Z restores the removal while its message shows, not the open paper's change, then undoes the change; axe. |
| `phone.spec.ts` | 6: at 375×740 with touch: opens the settings sheet, changes a setting, downloads, uses the rule set chip in the sheet, then manages a larger batch. | Two-row top bar with no rule set control, 44px touch targets, sheet focus return, read-only preview at full height, chip menu (in Batch settings) leaves New/Edit to larger screens, Duplicate chooses the copy, Undo toast covers no action; axe. |
| `setupCard.spec.ts` | Uses the set-up card on a computer (rule set menu, settings tiles, Lined drop area, Ctrl+U, Edit rule set on a starter; removes papers and undoes), then on a 390×844 phone with touch. | Starters have no Delete; tiles open the settings and Done closes them; the drop area's paper follows the Style; Ctrl+U opens the file picker; Edit on a starter opens and keeps its copy; removing papers moves focus to the next name (a second Enter removes nothing), Ctrl+Z restores them last first, and Undo sits bottom-left above the download bar at 1440×900; on the phone: no sideways scroll, no shortcut labels, no card frame or padding, tiles on one row, 44px touch targets, rule set menu a bottom sheet with every item reachable, Undo just above the download bar and inside the screen; axe. |
| `samplePaper.spec.ts` | Opens the tool at the sample address, downloads the sample's Worksheet, reloads. | Sample paper processed in the Batch; fragment cleared, so a reload adds nothing; no Share Link dialog; axe. |
| `landing.spec.ts` | Reads the landing page on phone, tablet and desktop; switches the before/after; uses every call to action and the sample link. | axe at 375/820/1440, no horizontal overflow, How it works beside or above its heading, calls to action open `/app`, reduced motion runs no animations, section links stay on the page, the desk's notes sit either side of its drawing at 1440, the sample link opens the tool with the sample paper and adds nothing to the hero at 1440 and exactly its line at 390; Editor heading on one line, demo stops after its plays and rests on the edit, demo text at least 11px. |
| `support.ts` | Shared helpers. | `dropFiles` (real drag-and-drop events), `finishTransitions` (wait out finite animations), `expectNoAxeViolations` (WCAG 2.2 AA after `finishTransitions`; names each failing element and why), `settleLanding` (stop loops, reveal sections, play demos to their end), `expectButtonLabelsInOneRun` (no visible flex `.btn` splits its words across flex items; run beside every axe check). |

## Connects

- Runs `npm run build` output; `playwright.config.ts` starts `vite preview`.
- Source PDFs made in memory with `../tests/fixtures/sourcePdf.ts` (and `fileIssues.ts`).
- The tool is at `/app`, the landing page at `/`.

## Why and gotchas

- CI runs on Linux, where Chromium sets the system fonts differently: other fallback fonts wrap text sooner, and line metrics round to whole pixels. Layout that passes on Windows can fail there (a 1060px section height, an "M" centred to 0.5px). After changing layout, text or fonts, run `npm run test:e2e:linux -- e2e/<spec>` (Docker) before pushing.

- Each worktree sets `E2E_PORT`; `reuseExistingServer` is off, so a run never tests another worktree's build.
- Real papers are copyrighted: every PDF is synthetic.
- axe flags contrast mid-transition (a toggle fading to pressed failed CI): `expectNoAxeViolations` waits out finite animations first. Landing also needs `settleLanding` to stop its loop and reveal sections.
- Reduced motion shortens transitions to 1 ms, not none: `finishTransitions` before counting running animations.
- `.btn` is `inline-flex` with a gap: text plus a span inside it become two flex items, so the gap replaces the space between the words, and Svelte drops a span's leading space. Wrap a mixed label in one span; `expectButtonLabelsInOneRun` fails otherwise.
- Chromium shows the before-unload warning only after the page has had a click: click something before reloading, or the test passes for the wrong reason.
- Bits tooltips have no `role=tooltip`: find them by `[data-tooltip-content]`.
- Card buttons and menu items share words with other names: use `exact: true`.
- File names show non-breaking hyphens: match "AY22-23" with `.` in regexes.
- The status bar's `role=status` also holds the phone-only line: match its first `span`.
