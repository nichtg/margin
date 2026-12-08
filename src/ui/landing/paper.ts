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

export type PaperMode = 'source' | 'worksheet';

const PAGE_FOOT_PT = 36;

export function blockHeight(block: PaperBlock): number {
  return block.source.bottom - block.source.top;
}

export function worksheetTop(block: PaperBlock): number {
  return (block.worksheet.page - 1) * paper.pageSize[1] + block.worksheet.top;
}

function worksheetBottom(block: PaperBlock): number {
  return worksheetTop(block) + blockHeight(block) + block.workingSpace;
}

export const shownHeight = Math.min(
  paper.pageSize[1],
  PAGE_FOOT_PT +
    Math.max(
      ...paper.blocks.map((b) => b.source.bottom),
      ...paper.blocks.filter((b) => b.worksheet.page === 1).map(worksheetBottom),
    ),
);
