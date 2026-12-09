import type { BatchSource } from '../../batch';
import type { PreviewPaper } from './previewPapers';
import { SAMPLE_PAPER_BASE64 } from './samplePaper.generated';

export function samplePaperBytes(): Uint8Array {
  return Uint8Array.from(atob(SAMPLE_PAPER_BASE64), (ch) => ch.charCodeAt(0));
}

const SAMPLE_NAME = 'Sample paper';

export const samplePaper: PreviewPaper = {
  id: null,
  name: SAMPLE_NAME,
  source: {
    name: SAMPLE_NAME,
    size: Math.floor((SAMPLE_PAPER_BASE64.length * 3) / 4),
    arrayBuffer: async () => samplePaperBytes().buffer as ArrayBuffer,
  },
};

export const samplePaperSource: BatchSource = {
  name: 'sample-paper.pdf',
  size: samplePaper.source.size,
  arrayBuffer: samplePaper.source.arrayBuffer,
};
