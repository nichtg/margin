import type { BuildResult, Plan } from '../engine';

// A Source PDF waiting in a Batch. A browser `File` fits this shape.
export interface BatchSource {
  name: string;
  size: number;
  arrayBuffer(): Promise<ArrayBuffer>;
}

// Builds one Worksheet. May take ownership of (transfer) the bytes it is given.
export type BuildOne = (sourcePdf: Uint8Array) => Promise<BuildResult>;

export interface BatchProgress {
  // 1-based position of the Source PDF now being processed.
  current: number;
  total: number;
}

// The outcome for one Source PDF in a Batch.
export interface BatchItem {
  // The Source PDF's file name, which its Worksheet keeps.
  name: string;
  plan: Plan | null;
  worksheetPdf: Uint8Array | null;
  // Set when processing the file failed outright.
  error?: string;
}

export interface RunBatchHooks {
  onProgress?: (progress: BatchProgress) => void;
  // Called as each Source PDF finishes, so results can be shown before the Batch ends.
  onItem?: (item: BatchItem, index: number) => void;
  // Cancels the Batch: no further file is built, and the one in progress is not reported.
  signal?: AbortSignal;
}

// Processes a Batch one Source PDF at a time. Each file's bytes are read only
// when its turn comes and are not kept once its Worksheet is built.
export async function runBatch(
  sources: readonly BatchSource[],
  build: BuildOne,
  hooks: RunBatchHooks = {},
): Promise<BatchItem[]> {
  const items: BatchItem[] = [];
  for (const [index, source] of sources.entries()) {
    if (hooks.signal?.aborted) break;
    hooks.onProgress?.({ current: index + 1, total: sources.length });
    const item = await buildItem(source, build);
    if (hooks.signal?.aborted) break;
    items.push(item);
    hooks.onItem?.(item, index);
  }
  return items;
}

// Builds one Source PDF, reading its bytes afresh. Used for each file of a
// Batch, and again when the student changes something in the editor.
export async function buildItem(source: BatchSource, build: BuildOne): Promise<BatchItem> {
  try {
    const result = await build(new Uint8Array(await source.arrayBuffer()));
    return { name: source.name, plan: result.plan, worksheetPdf: result.worksheetPdf };
  } catch (e) {
    return { name: source.name, plan: null, worksheetPdf: null, error: e instanceof Error ? e.message : String(e) };
  }
}
