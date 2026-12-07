import JSZip from 'jszip';
import type { BatchItem } from './runBatch';

export interface BatchZip {
  fileName: string;
  bytes: Uint8Array;
}

export function batchZipName(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `margin-worksheets-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.zip`;
}

export async function zipWorksheets(items: readonly BatchItem[], date: Date): Promise<BatchZip> {
  const zip = new JSZip();
  const used = new Set<string>();
  for (const item of items) {
    if (!item.worksheetPdf) continue;
    const name = uniqueName(item.name, used);
    used.add(name.toLowerCase());
    zip.file(name, item.worksheetPdf);
  }
  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'STORE' });
  return { fileName: batchZipName(date), bytes };
}

function uniqueName(name: string, used: Set<string>): string {
  if (!used.has(name.toLowerCase())) return name;
  const dot = name.lastIndexOf('.');
  const [stem, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
  for (let n = 2; ; n++) {
    const candidate = `${stem} (${n})${ext}`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
}
