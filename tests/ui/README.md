# ui

UI tests: server-side render or pure helpers; no browser.

| File | Checks |
| --- | --- |
| `workspaceShell.test.ts` | Set-up card, progress card, top bar and batch list wording. |
| `failures.test.ts` | Batch list groups, failure cards, Remove and ZIP messages. |
| `batchSettings.test.ts` | Batch settings radios and switch; the panel's settings group. |
| `editor.test.ts` | Editor overlays, page ranges, status line, zoom, handles, mark helpers, Question panel. |
| `phone.test.ts` | Phone paper picker, preview line, drop button, set-up card. |
| `previewPapers.test.ts` | Which papers the preview can show, start paper, picker groups. |
| `landing.test.ts` | Landing page wording; banned claims; footer holds only the name and GitHub link. |
| `visualSystem.test.ts` | Token contrast (WCAG 2.2 AA), no CSS comments, no hard-coded colours, hover only in `@media (hover: hover)`, no `outline: none`, primary button rests on a solid colour, no button lifts on hover; the landing page and buttons cast no resting shadow and take their corners from the radius scale. |
| `landingPaper.test.ts` | `src/ui/landing/paper.json` matches the script's output (`npm run landing:paper` updates it). |
| `linkPreview.test.ts` | Landing page title, description and Open Graph/Twitter tags; `public/link-preview.png` matches the script (`npm run link:preview` redraws it). |
| `samplePaper.test.ts` | Sample paper module matches the script; what the starters find on it (`npm run sample:paper` updates it). |
