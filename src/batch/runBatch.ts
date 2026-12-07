import type { BuildResult, Plan } from '../engine';

export interface BatchSource {
  name: string;
  size: number;
  arrayBuffer(): Promise<ArrayBuffer>;
}

export type BuildOne = (sourcePdf: Uint8Array) => Promise<BuildResult>;

export interface BatchProgress {
  current: number;
  total: number;
}

export interface BatchItem {
  name: string;
  plan: Plan | null;
  worksheetPdf: Uint8Array | null;
  error?: string;
}

export interface RunBatchHooks {
  onProgress?: (progress: BatchProgress) => void;
  onItem?: (item: BatchItem, index: number) => void;
  signal?: AbortSignal;
}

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

export async function buildItem(source: BatchSource, build: BuildOne): Promise<BatchItem> {
  try {
    const result = await build(new Uint8Array(await source.arrayBuffer()));
    return { name: source.name, plan: result.plan, worksheetPdf: result.worksheetPdf };
  } catch (e) {
    return { name: source.name, plan: null, worksheetPdf: null, error: e instanceof Error ? e.message : String(e) };
  }
}
