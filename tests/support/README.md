# support

Shared test helpers.

| File | Purpose |
| --- | --- |
| `visibleText.ts` | `readVisibleText`: text actually visible on each Worksheet page (clip-aware). |
| `pdfImages.ts` | `countImagesPerPage`. |
| `ruleSets.ts` | `questionNRuleSet`, `defaultOptions`. |
| `css.ts` | Stylesheet scanning, CSS rules with their at-rules and root tokens (from `scripts/stylesheet.ts`), `contrast`, `mix`. |
| `ruleTester.ts` | ESLint `RuleTester` wired to Vitest; `svelte(code)` for Svelte cases. |
| `bannedPhrases.ts` | `BANNED_PHRASES` (no speed claims, no "no upload") and `says`. |
| `readmes.ts` | `readmeProblems`: the folder README check. |

## Why and gotchas

- pdf.js reports text clipped away by a form's box: compare Worksheet text with `readVisibleText`, never raw text items.
- `readVisibleText` drops pdf.js's whitespace-only items and matches items to drawn runs by text, since pdf.js leaves out some runs (e.g. off the page).
