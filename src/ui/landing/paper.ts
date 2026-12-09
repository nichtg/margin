import generated from './paper.json' with { type: 'json' };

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

export const [PAGE_WIDTH, PAGE_HEIGHT] = paper.pageSize;
export const FOOT_MARGIN_PT = 36;
const BASELINE_FROM_TOP_EM = 0.8;

export const lineBaseline = (line: PaperLine) => line.top + line.size * BASELINE_FROM_TOP_EM;

export const blockHeight = (block: PaperBlock) => block.source.bottom - block.source.top;

export const worksheetTop = (block: PaperBlock) => (block.worksheet.page - 1) * PAGE_HEIGHT + block.worksheet.top;

export const shownHeight = Math.min(
  PAGE_HEIGHT,
  FOOT_MARGIN_PT +
    Math.max(
      ...paper.blocks.map((block) => block.source.bottom),
      ...paper.blocks.filter((block) => block.worksheet.page === 1).map((block) => worksheetTop(block) + blockHeight(block) + block.workingSpace),
    ),
);
