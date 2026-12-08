# e2e

Browser journeys (Playwright, Chromium) against the built site served by `vite preview`. One file per journey: what a student does end to end, and what it checks.

| File | Journey: the student… | Checks |
| --- | --- | --- |
| `singlePaper.spec.ts` | 1: picks Own page, drops one paper, downloads its Worksheet, then picks ¼ page in the panel and downloads again. | Set-up copy, privacy line, batch of one folds the list, Worksheet file name and text per page before and after the rebuild; axe. |
| `mixedBatch.spec.ts` | 2: drops six papers of every kind; removes one with Undo; adds an unlocked copy; downloads the ZIP; makes a new rule set for a paper with no Questions. | Statuses, counts, groups, failure cards, Undo, ZIP contents (jszip), preview picker lists only readable papers, re-run on Done. |
| `shareLink.spec.ts` | 3: opens a Share Link on the landing page, saves the shared Rule Set, duplicates it in Rule Set mode, previews on the sample paper and a chosen PDF, draws Ignore Zones, deletes, imports. | Forwarding to `/app`, import dialog, live preview readout, manual bands by keyboard and drag, Cancel keeps nothing, Delete asks with Cancel focused. |
| `editor.spec.ts` | 4: moves a boundary (drag and keyboard), splits a Question, makes a skipped label match a Question, merges Sub-parts at one boundary, marks one "Not a question". | Rebuilt Worksheet lines and pages after each edit; toolbar names, shortcuts, one tab stop; zoom and Escape; leave-page warning only with edits; axe. |
| `handMarking.spec.ts` | 5: drops a scan beside a readable paper, marks two Questions by hand (click, then keyboard), renames one, downloads both. | Scan moves from To check to Ready, Question buttons appear and rename, ZIP holds both Worksheets; axe. |
| `phone.spec.ts` | 6: at 375×740 with touch: opens the settings sheet, changes a setting, downloads, then manages a larger batch. | Two-row top bar, 44px touch targets, sheet focus return, read-only preview at full height, chip menu leaves New/Edit to larger screens, Undo toast covers no action; axe. |
| `samplePaper.spec.ts` | 7: has no PDF to hand, follows "Try it with a sample paper" from the hero, downloads its Worksheet, reloads. | Link sits under the hero's call to action and points at `/app#sample`; sample paper processed in the Batch; fragment cleared, so a reload adds nothing; `#sample` raises no Share Link dialog; axe. |
| `landing.spec.ts` | Reads the landing page on phone, tablet and desktop; switches the before/after; hovers and uses every call to action; opens and closes an FAQ item. | axe at 375/820/1440, no horizontal overflow, calls to action open `/app`, reduced motion runs no animations, section links stay on the page, a primary button fades on hover without moving, nothing casts a resting shadow, an FAQ item opens and closes by Enter, Space and click, grows through in-between heights, and opens at once under reduced motion, the "M" ink sits within 0.5px of its mark's centre at 4x zoom. |
| `landingEditor.spec.ts` | Scrolls to the landing page's editor demo, away and back, with and without reduced motion. | Demo plays a few finite runs per entry into view and rests on the edit, reduced motion shows the edit still, demo text at least 11px at 375/820/1440, the drag handle crosses no line of text. |
| `support.ts` | Shared helpers. | `dropFiles` (real drag-and-drop events), `finishTransitions` (wait out finite animations), `expectNoAxeViolations` (WCAG 2.2 AA after `finishTransitions`; names each failing element and why), `settleLanding` (stop loops, reveal sections). |

## Connects

- Runs `npm run build` output; `playwright.config.ts` starts `vite preview`.
- Source PDFs made in memory with `../tests/fixtures/sourcePdf.ts` (and `fileIssues.ts`).
- The tool is at `/app`, the landing page at `/`.

## Why and gotchas

- Each worktree sets `E2E_PORT`; `reuseExistingServer` is off, so a run never tests another worktree's build.
- Real papers are copyrighted: every PDF is synthetic.
- axe flags contrast mid-transition (a toggle fading to pressed failed CI): `expectNoAxeViolations` waits out finite animations first. Landing also needs `settleLanding` to stop its loop and reveal sections.
- Reduced motion shortens transitions to 1 ms, not none: `finishTransitions` before counting running animations.
- Bits tooltips have no `role=tooltip`: find them by `[data-tooltip-content]`.
- Card buttons and menu items share words with other names: use `exact: true`.
- File names show non-breaking hyphens: match "AY22-23" with `.` in regexes.
- The status bar's `role=status` also holds the phone-only line: match its first `span`.
