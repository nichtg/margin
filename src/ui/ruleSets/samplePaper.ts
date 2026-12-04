import { SAMPLE_PAPER_BASE64 } from './samplePaper.generated';

// The built-in sample paper's bytes. A fresh copy each call, since the engine takes ownership of what it is sent.
export function samplePaperBytes(): Uint8Array {
  return Uint8Array.from(atob(SAMPLE_PAPER_BASE64), (ch) => ch.charCodeAt(0));
}
