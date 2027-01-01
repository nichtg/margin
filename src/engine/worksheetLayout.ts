import type { Band, Plan, Region, WorkingSpaceAmount } from './types';
import { labelledWorkingSpacePieces } from './workingSpacePieces';

const WORKING_SPACE_FRACTION: Record<Exclude<WorkingSpaceAmount, 'page'>, number> = {
  quarter: 0.25,
  half: 0.5,
  full: 1,
};

export const PAGE_MARGIN = 36;
const SHRINKABLE_WORKING_SPACE_FRACTION_OF_PRINTABLE_HEIGHT = 0.1;
const NEGLIGIBLE_POINTS = 0.01;

export interface Block {
  regions: Region[];
  workingSpace: boolean;
  label?: string;
}

export interface WorksheetContent {
  frontMatterPages: number[];
  blocks: Block[];
}

export interface LayoutOptions {
  workingSpace: WorkingSpaceAmount;
  pageSize: [number, number];
  marks: Band[][];
  sourceWidths: number[];
}

export interface Slice {
  page: number;
  top: number;
  bottom: number;
  y: number;
  scale: number;
}

export interface WorkingSpaceBox {
  top: number;
  bottom: number;
  label: string;
}

export interface WorksheetPageLayout {
  sourcePage: number | null;
  slices: Slice[];
  workingSpaces: WorkingSpaceBox[];
}

export function worksheetContent(plan: Plan, keepFrontMatter: boolean): WorksheetContent {
  const keptFrontMatter = keepFrontMatter ? plan.frontMatter : null;
  const frontBlock: Block = { regions: keptFrontMatter?.regions ?? [], workingSpace: false };
  const blocks: Block[] = keepFrontMatter ? [frontBlock] : [];
  let previous = frontBlock;
  for (const q of plan.questions) {
    if (q.discarded) {
      previous.regions = [...previous.regions, ...q.regions];
      continue;
    }
    const own = labelledWorkingSpacePieces(q).map(({ regions, label }) => ({ regions, workingSpace: true, label }));
    blocks.push(...own);
    previous = own[own.length - 1];
  }
  return { frontMatterPages: keptFrontMatter?.pages ?? [], blocks };
}

export function layOutWorksheet(content: WorksheetContent, options: LayoutOptions): WorksheetPageLayout[] {
  const copied = content.frontMatterPages.map((n) => ({ sourcePage: n, slices: [], workingSpaces: [] }));
  const writer = new BlockWriter(options);
  for (const block of content.blocks) writer.place(block);
  return [...copied, ...writer.pages];
}

class BlockWriter {
  readonly pages: WorksheetPageLayout[] = [];
  readonly #options: LayoutOptions;
  readonly #width: number;
  readonly #height: number;
  readonly #workingSpace: number;
  readonly #shrinkAllowance: number;
  #page!: WorksheetPageLayout;
  #cursor = 0;

  constructor(options: LayoutOptions) {
    this.#options = options;
    [this.#width, this.#height] = options.pageSize;
    const amount = options.workingSpace;
    const printableHeight = this.#height - 2 * PAGE_MARGIN;
    this.#workingSpace = amount === 'page' ? 0 : Math.min(this.#height * WORKING_SPACE_FRACTION[amount], printableHeight);
    this.#shrinkAllowance = amount === 'quarter' || amount === 'half' ? printableHeight * SHRINKABLE_WORKING_SPACE_FRACTION_OF_PRINTABLE_HEIGHT : 0;
    this.#newPage();
  }

  place(block: Block) {
    const ownPage = this.#options.workingSpace === 'page' && block.workingSpace;
    const space = block.workingSpace ? this.#workingSpace : 0;
    const shrinkAllowance = space > 0 ? this.#shrinkAllowance : 0;
    const blockHeight = block.regions.reduce((sum, r) => sum + (r.bottom - r.top) * this.#scaleOf(r.page), 0);
    if (!this.#atTop() && (ownPage || blockHeight + space > this.#remaining() + shrinkAllowance)) this.#newPage();
    for (const region of block.regions) this.#placeRegion(region);
    const label = block.label ?? '';
    if (ownPage) this.#addWorkingSpace(this.#height - PAGE_MARGIN, label);
    else if (space > 0) {
      if (space > this.#remaining() + shrinkAllowance) this.#newPage();
      this.#addWorkingSpace(this.#cursor + Math.min(space, this.#remaining()), label);
    }
  }

  #placeRegion(region: Region) {
    const scale = this.#scaleOf(region.page);
    if (!this.#atTop() && (region.bottom - region.top) * scale > this.#remaining()) this.#newPage();
    let top = region.top;
    while (region.bottom - top > NEGLIGIBLE_POINTS) {
      top = this.#placeSlice(region, top, scale);
      if (region.bottom - top > NEGLIGIBLE_POINTS) this.#newPage();
    }
  }

  #placeSlice(region: Region, top: number, scale: number): number {
    const room = this.#remaining() / scale;
    const bottom = region.bottom - top <= room ? region.bottom : cutBetweenLines(this.#options.marks[region.page - 1] ?? [], top, top + room);
    this.#page.slices.push({ page: region.page, top, bottom, y: this.#cursor, scale });
    this.#cursor += (bottom - top) * scale;
    return bottom;
  }

  #addWorkingSpace(bottom: number, label: string) {
    this.#page.workingSpaces.push({ top: this.#cursor, bottom, label });
    this.#cursor = bottom;
  }

  #newPage() {
    this.#page = { sourcePage: null, slices: [], workingSpaces: [] };
    this.pages.push(this.#page);
    this.#cursor = PAGE_MARGIN;
  }

  #atTop = () => this.#cursor === PAGE_MARGIN;
  #remaining = () => this.#height - PAGE_MARGIN - this.#cursor;
  #scaleOf = (pageNumber: number) => Math.min(1, this.#width / this.#options.sourceWidths[pageNumber - 1]);
}

function cutBetweenLines(marks: Band[], top: number, limit: number): number {
  const clear = (y: number) => !marks.some((m) => m.top < y && y < m.bottom);
  const candidates = [limit, ...marks.flatMap((m) => [m.top, m.bottom])].filter((y) => y > top + (limit - top) / 2 && y <= limit);
  const cuts = candidates.filter(clear);
  return cuts.length ? Math.max(...cuts) : limit;
}
