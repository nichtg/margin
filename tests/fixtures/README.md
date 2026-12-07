# fixtures

Synthetic Source PDFs and broken files for tests and scripts.

| File | Purpose |
| --- | --- |
| `sourcePdf.ts` | `makeSourcePdf`: synthetic Source PDFs (text, images, rules, headers, page sizes). |
| `fileIssues.ts` | Broken files: `passwordProtect`, `truncate`, `ownerPasswordOnly`. |
| `sourcePdf.test.ts` | The fixture generator itself. |

## Why and gotchas

- Real papers are copyrighted: every Source PDF is synthetic. Text `y` = baseline; image `y` = top edge; points from top-left.
- Password fixture isn't really encrypted: readers stop at the password. Owner-password-only fixture opens, but copying without decrypting gives garbage.
