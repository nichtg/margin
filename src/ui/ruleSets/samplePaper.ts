import type { PreviewPaper } from './previewPapers';
import { SAMPLE_PAPER_BASE64 } from './samplePaper.generated';

// The built-in sample paper's bytes. A fresh copy each call, since the engine takes ownership of what it is sent.
export function samplePaperBytes(): Uint8Array {
  return Uint8Array.from(atob(SAMPLE_PAPER_BASE64), (ch) => ch.charCodeAt(0));
}

const SAMPLE_NAME = 'Sample paper';

// The sample paper as the rule set preview shows it.
export const samplePaper: PreviewPaper = {
  id: null,
  name: SAMPLE_NAME,
  source: {
    name: SAMPLE_NAME,
    size: Math.floor((SAMPLE_PAPER_BASE64.length * 3) / 4),
    arrayBuffer: async () => samplePaperBytes().buffer as ArrayBuffer,
  },
};
