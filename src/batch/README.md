# batch

Runs a Batch: many Source PDFs, one Worksheet each, one at a time.

| File | Purpose |
| --- | --- |
| `index.ts` | Public exports. |
| `runBatch.ts` | `runBatch` (sequential, progress and per-item hooks, abort signal) and `buildItem` (one file, bytes read afresh). |
| `limits.ts` | `MAX_BATCH_FILES` (100), `MAX_BATCH_BYTES` (500 MB), `checkBatchSize` refusal message. |
| `zip.ts` | `zipWorksheets`: one ZIP of built Worksheets, names de-duplicated; `batchZipName`. |

## Connects

- `../workspace/workspace.ts` drives it; the build function it passes calls `../worker/engineClient`.
- No PDF code here; safe in the main bundle.

## Why and gotchas

- Bytes read only when a file's turn comes, dropped once its Worksheet is built: keeps memory flat for big Batches.
- `BuildOne` may take ownership (transfer) of the bytes it gets: never reuse them.
- Aborting stops before the next file; the one in flight is not reported.
- ZIP stores PDFs uncompressed (`STORE`): already compressed.
- ZIP name uses the student's local date. Clashing names become `paper (2).pdf`.
