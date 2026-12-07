# worker

Runs the engine in a Web Worker, off the UI thread.

| File | Purpose |
| --- | --- |
| `engine.worker.ts` | Worker entry: queues requests, one at a time; runs `buildWorksheet` or `readPdfText`. |
| `engineClient.ts` | UI-side `EngineClient`: `build(bytes, BuildRequest)` and `readText(...)` as promises. |
| `protocol.ts` | Request and response message types between UI and worker. |

## Connects

- `../ui/App.svelte` wires `EngineClient.build` into the `Workspace` as its build function.
- `../ui/ruleSets/RulePreview.svelte` runs its own client for the Rule Set preview.
- Worker imports `../engine` (index) and `../pdf/`: pdf-lib and pdf.js live in the worker chunk only.

## Why and gotchas

- One request at a time: only one Source PDF in memory being processed.
- Source PDF bytes are **transferred**, not copied: the caller loses them. Re-read the file for each build. Worksheet bytes come back transferred too.
- Bytes live only in memory; nothing is stored.
- Messages go through structured clone: never put Svelte `$state` proxies into a request (DataCloneError, shown as "Margin can't open this file"). Copy positions; use `$state.raw`.
- `plan` in a build request = re-render from that Plan, skip detection.
