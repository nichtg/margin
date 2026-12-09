import generated from './paper.json';

export interface LandingPaper {
  pageSize: [number, number];
  blocks: PaperBlock[];
}

export interface PaperBlock {
  label: string | null;
  source: { top: number; bottom: number };
  worksheet: { page: number; top: number };
  workingSpace: number;
  lines: PaperLine[];
}

export interface PaperLine {
  text: string;
  x: number;
  top: number;
  size: number;
  bold: boolean;
}

export const paper = generated as LandingPaper;

export function blockHeight(block: PaperBlock): number {
  return block.source.bottom - block.source.top;
}
