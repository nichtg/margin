import type { BatchSource } from '../../batch';
import { SAMPLE_PAPER_BASE64 } from './samplePaper.generated';

export function samplePaperBytes(): Uint8Array {
  return Uint8Array.from(atob(SAMPLE_PAPER_BASE64), (ch) => ch.charCodeAt(0));
}

export const samplePaperSource: BatchSource = {
  name: 'sample-paper.pdf',
  size: Math.floor((SAMPLE_PAPER_BASE64.length * 3) / 4),
  arrayBuffer: async () => samplePaperBytes().buffer as ArrayBuffer,
};
