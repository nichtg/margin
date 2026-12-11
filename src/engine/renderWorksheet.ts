import { PDFDocument, rgb, type PDFPage } from '@cantoo/pdf-lib';
import type { Band, Region, WorkingSpaceAmount, WorkingSpaceStyle } from './types';

const WORKING_SPACE_FRACTION: Record<Exclude<WorkingSpaceAmount, 'page'>, number> = {
  quarter: 0.25,
  half: 0.5,
  full: 1,
};

export const PAGE_MARGIN = 36;
const SHRINKABLE_WORKING_SPACE_FRACTION_OF_PRINTABLE_HEIGHT = 0.1;

export interface Block {
  regions: Region[];
  workingSpace: boolean;
}

export interface WorksheetContent {
  frontMatterPages: number[];
  blocks: Block[];
}

export interface RenderOptions {
  workingSpace: WorkingSpaceAmount;
  workingSpaceStyle?: WorkingSpaceStyle;
  pageSize: [number, number];
  marks: Band[][];
}

export async function renderWorksheet(source: PDFDocument, content: WorksheetContent, options: RenderOptions): Promise<Uint8Array> {
  const worksheet = await PDFDocument.create();
  const sourcePages = await worksheet.copyPages(source, source.getPageIndices());
  for (const n of content.frontMatterPages) worksheet.addPage(sourcePages[n - 1]);
  const writer = new BlockWriter(worksheet, { source, sourcePages }, options);
  for (const block of content.blocks) await writer.place(block);
  return worksheet.save();
}

const NEGLIGIBLE_POINTS = 0.01;

class BlockWriter {
  readonly #worksheet: PDFDocument;
  readonly #source: PDFDocument;
  readonly #sourcePages: PDFPage[];
  readonly #options: RenderOptions;
  readonly #width: number;
  readonly #height: number;
  readonly #workingSpace: number;
  readonly #shrinkAllowance: number;
  #page!: PDFPage;
  #cursor = 0;

  constructor(worksheet: PDFDocument, from: { source: PDFDocument; sourcePages: PDFPage[] }, options: RenderOptions) {
    this.#worksheet = worksheet;
    this.#source = from.source;
    this.#sourcePages = from.sourcePages;
    this.#options = options;
    [this.#width, this.#height] = options.pageSize;
    const amount = options.workingSpace;
    const printableHeight = this.#height - 2 * PAGE_MARGIN;
    this.#workingSpace = amount === 'page' ? 0 : Math.min(this.#height * WORKING_SPACE_FRACTION[amount], printableHeight);
    this.#shrinkAllowance = amount === 'quarter' || amount === 'half' ? printableHeight * SHRINKABLE_WORKING_SPACE_FRACTION_OF_PRINTABLE_HEIGHT : 0;
    this.#newPage();
  }

  async place(block: Block) {
    const ownPage = this.#options.workingSpace === 'page' && block.workingSpace;
    const space = block.workingSpace ? this.#workingSpace : 0;
    const shrinkAllowance = space > 0 ? this.#shrinkAllowance : 0;
    const blockHeight = block.regions.reduce((sum, r) => sum + (r.bottom - r.top) * this.#scaleOf(r.page), 0);
    if (!this.#atTop() && (ownPage || blockHeight + space > this.#remaining() + shrinkAllowance)) this.#newPage();
    for (const region of block.regions) await this.#placeRegion(region);
    if (ownPage) this.#drawWorkingSpace(this.#height - PAGE_MARGIN);
    else if (space > 0) {
      if (space > this.#remaining() + shrinkAllowance) this.#newPage();
      this.#drawWorkingSpace(this.#cursor + Math.min(space, this.#remaining()));
    }
  }

  async #placeRegion(region: Region) {
    const scale = this.#scaleOf(region.page);
    if (!this.#atTop() && (region.bottom - region.top) * scale > this.#remaining()) this.#newPage();
    let top = region.top;
    while (region.bottom - top > NEGLIGIBLE_POINTS) {
      top = await this.#placeSlice(region, top, scale);
      if (region.bottom - top > NEGLIGIBLE_POINTS) this.#newPage();
    }
  }

  async #placeSlice(region: Region, top: number, scale: number): Promise<number> {
    const room = this.#remaining() / scale;
    const bottom = region.bottom - top <= room ? region.bottom : cutBetweenLines(this.#options.marks[region.page - 1], top, top + room);
    const embedded = await this.#worksheet.embedPage(this.#sourcePages[region.page - 1], boundingBox(this.#source, region.page, top, bottom));
    this.#page.drawPage(embedded, { x: 0, y: this.#height - this.#cursor - embedded.height * scale, xScale: scale, yScale: scale });
    this.#cursor += (bottom - top) * scale;
    return bottom;
  }

  #drawWorkingSpace(bottom: number) {
    drawWorkingSpace(this.#page, this.#options.workingSpaceStyle, this.#cursor, bottom);
    this.#cursor = bottom;
  }

  #newPage() {
    this.#page = this.#worksheet.addPage([this.#width, this.#height]);
    this.#cursor = PAGE_MARGIN;
  }

  #atTop = () => this.#cursor === PAGE_MARGIN;
  #remaining = () => this.#height - PAGE_MARGIN - this.#cursor;
  #scaleOf = (pageNumber: number) => Math.min(1, this.#width / this.#source.getPage(pageNumber - 1).getCropBox().width);
}

const POINTS_PER_MM = 72 / 25.4;
const RULED_LINE_GAP_POINTS = 24;
const GRID_SQUARE_POINTS = 5 * POINTS_PER_MM;
const RULING = { thickness: 0.5, color: rgb(0.75, 0.75, 0.75) };

function drawWorkingSpace(page: PDFPage, style: WorkingSpaceStyle = 'blank', top: number, bottom: number) {
  if (style === 'blank') return;
  const { width, height } = page.getSize();
  const left = PAGE_MARGIN;
  const right = width - PAGE_MARGIN;
  const line = (x1: number, y1: number, x2: number, y2: number) =>
    page.drawLine({ start: { x: x1, y: height - y1 }, end: { x: x2, y: height - y2 }, ...RULING });

  if (style === 'lined') {
    for (let i = 1; top + i * RULED_LINE_GAP_POINTS < bottom; i++) line(left, top + i * RULED_LINE_GAP_POINTS, right, top + i * RULED_LINE_GAP_POINTS);
    return;
  }
  const rows = Math.floor((bottom - top) / GRID_SQUARE_POINTS);
  const columns = Math.floor((right - left) / GRID_SQUARE_POINTS);
  const gridRight = left + columns * GRID_SQUARE_POINTS;
  const gridBottom = top + rows * GRID_SQUARE_POINTS;
  for (let i = 0; i <= rows; i++) line(left, top + i * GRID_SQUARE_POINTS, gridRight, top + i * GRID_SQUARE_POINTS);
  for (let i = 0; i <= columns; i++) line(left + i * GRID_SQUARE_POINTS, top, left + i * GRID_SQUARE_POINTS, gridBottom);
}

function cutBetweenLines(marks: Band[], top: number, limit: number): number {
  const clear = (y: number) => !marks.some((m) => m.top < y && y < m.bottom);
  const candidates = [limit, ...marks.flatMap((m) => [m.top, m.bottom])].filter((y) => y > top + (limit - top) / 2 && y <= limit);
  const cuts = candidates.filter(clear);
  return cuts.length ? Math.max(...cuts) : limit;
}

function boundingBox(source: PDFDocument, pageNumber: number, top: number, bottom: number) {
  const box = source.getPage(pageNumber - 1).getCropBox();
  const pdfTop = box.y + box.height - top;
  return { left: box.x, right: box.x + box.width, top: pdfTop, bottom: pdfTop - (bottom - top) };
}
