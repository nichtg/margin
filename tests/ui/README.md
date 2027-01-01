# ui

UI tests: server-side render or pure helpers; no browser.

| File | Checks |
| --- | --- |
| `workspaceShell.test.ts` | Set-up card (picker caption, Edit rule set, settings tiles, open settings with Done, changed-for-this-batch notes and “· changed” tiles, drop area pattern, Choose PDFs shortcut), top bar and batch list wording. |
| `setupBatch.test.ts` | The set-up card's Batch list (heading counts, Open / Check / × per status, names in titles, re-run message) and its download bar (count-only caption, quiet until a paper is Ready). |
| `failures.test.ts` | Batch list groups, failure cards, Remove and ZIP messages. |
| `fileName.test.ts` | Which end of a long file name stays whole (last two words, a last word up to 24 characters, else none, so the name is cut at its end). |
| `batchSettings.test.ts` | Batch settings radios and switch; the panel's settings group, rule set first. |
| `questionLabelSection.test.ts` | Question labels checkbox list ("Labels look like" with the first label word and a space, custom symbols removable, "+ Other", the only ticked ending locked with its reason), the closed Advanced pattern and the options it turns off; the four offered Sub-part styles plus any kept. |
| `editor.test.ts` | Question Editor overlays (a "Not a question" as a strip), page ranges, status line, zoom steps and keys, handles (an end after the "Not a question"s that run on from it, the chip and note when a drag removes Questions), mark helpers (the mark line's starting point and chip), Question panel and its segmented toolbar, Undo and ⋯ menu in the header (Undo on only with a change to undo), Earlier and Later while moving, both on during a rebuild, Looks right in the paper panel; the top bar's Worksheet tab with no Worksheet, Mark questions on found papers, and Done while marking. |
| `phone.test.ts` | Phone Batch list (collapsed), preview line, the docked Question toolbar (Sub-part list closed, Undo and the ⋯ menu, Earlier and Later, Looks right), drop button, set-up card (offers Edit rule set). |
| `ruleSetSettings.test.ts` | The Rule Set Editor's settings column: name and description above the sections, section order, which section opens by itself (only the first that needs a fix), "e.g." placeholders, examples named for their settings. |
| `landing.test.ts` | Landing page wording; banned claims; where its links go. |
| `readyToWrite.test.ts` | The desk's two pages: which Questions fit with a quarter or half page of Working Space, ruled lined or grid. |
| `landingSections.test.ts` | Each landing section renders on its own, and the page is exactly its sections in order. |
| `visualSystem.test.ts` | Token contrast (WCAG 2.2 AA, Graphite, Danger Wash / Danger Rust and placeholders on Page White included); placeholders italic in `--placeholder`; the tool's main buttons (`.btn`) fill only from Graphite, only Done and the cover-page switch are black in the Rule Set Editor; selected keys, view switches, pressed tools and the flat paper picker; no CSS comments, no hard-coded colours, hover only in `@media (hover: hover)`, no `outline: none`; the tool's widths, and every script's `MediaQuery`, come from `breakpoints.ts`; landing components use no global `app.css` class but `btn` and `sr-only`, so a generic name like `.label` never leaks in. |
| `landingPaper.test.ts` | `src/ui/landing/paper.json` matches the script's output (`npm run landing:paper` updates it). |
| `linkPreview.test.ts` | Landing page title, description and Open Graph/Twitter tags; `public/link-preview.png` matches the script (`npm run link:preview` redraws it). |
| `samplePaper.test.ts` | Sample paper module matches the script; what the starters find on it (`npm run sample:paper` updates it). |
