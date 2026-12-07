# batch

Batch tests: running many Source PDFs, one Worksheet each.

| File | Checks |
| --- | --- |
| `batch.test.ts` | `checkBatchSize`, `runBatch` (order, progress, abort), `buildItem`, `zipWorksheets` (names, de-duplication). |
| `fileIssues.test.ts` | A Batch with damaged, password and non-PDF files still finishes the rest. |
