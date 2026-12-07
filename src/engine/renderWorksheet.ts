import { PDFDocument, rgb, type PDFPage } from '@cantoo/pdf-lib';
import type { Region, WorkingSpaceAmount, WorkingSpaceStyle } from './types';

// Working Space height as a fraction of the Worksheet page height ("own page" is the rest of the page).
const WORKING_SPACE_FRACTION: Record<Exclude<WorkingSpaceAmount, 'page'>, number> = {
  quarter: 0.25,
  half: 0.5,
  full: 1,
};

// Blank space (points) kept at the top and bottom of every laid-out Worksheet page.
export const PAGE_MARGIN = 36;

// Content laid out in order: a Question, or Front Matter above the first Question.
export interface Block {
  regions: Region[];
  workingSpace: boolean;
}

export interface WorksheetContent {
  // 1-based Source PDF pages copied unchanged at the start.
  frontMatterPages: number[];
  blocks: Block[];
}

export interface RenderOptions {
  workingSpace: WorkingSpaceAmount;
  // Blank when left out.
  workingSpaceStyle?: WorkingSpaceStyle;
  // Worksheet page size in points: the Source PDF's page size.
  pageSize: [number, number];
  // Printed extents on each Source PDF page (index = page - 1), so tall Regions split between lines.
  marks: { top: number; bottom: number }[][];
}

// Copies Front Matter pages, then stacks each block's Regions as embedded page crops, adding Working Space.
// A block that doesn't fit with its Working Space starts a new page; a Region taller than a page continues.
export async function renderWorksheet(source: PDFDocument, content: WorksheetContent, options: RenderOptions): Promise<Uint8Array> {
  const worksheet = await PDFDocument.create();
  const sourcePages = await worksheet.copyPages(source, source.getPageIndices());
  for (const n of content.frontMatterPages) worksheet.addPage(sourcePages[n - 1]);
  const writer = new BlockWriter(worksheet, { source, sourcePages }, options);
  for (const block of content.blocks) await writer.place(block);
  return worksheet.save();
}

// Less of a Region than this (points) left to place is rounding, not content.
const LEFTOVER = 0.01;

// Writes blocks one after another onto Worksheet pages, starting a new page when one is full.
class BlockWriter {
  readonly #worksheet: PDFDocument;
  readonly #source: PDFDocument;
  readonly #sourcePages: PDFPage[];
  readonly #options: RenderOptions;
  readonly #width: number;
  readonly #height: number;
  // Working Space under each block, in points; "own page" takes the rest of the page instead.
  readonly #workingSpace: number;
  #page!: PDFPage;
  // Distance from the top of the current page to the next free spot.
  #cursor = 0;

  constructor(worksheet: PDFDocument, from: { source: PDFDocument; sourcePages: PDFPage[] }, options: RenderOptions) {
    this.#worksheet = worksheet;
    this.#source = from.source;
    this.#sourcePages = from.sourcePages;
    this.#options = options;
    [this.#width, this.#height] = options.pageSize;
    const amount = options.workingSpace;
    // "1 page" is a whole blank page: at most a page less its margins.
    this.#workingSpace = amount === 'page' ? 0 : Math.min(this.#height * WORKING_SPACE_FRACTION[amount], this.#height - 2 * PAGE_MARGIN);
    this.#newPage();
  }

  async place(block: Block) {
    const ownPage = this.#options.workingSpace === 'page' && block.workingSpace;
    const space = block.workingSpace ? this.#workingSpace : 0;
    const blockHeight = block.regions.reduce((sum, r) => sum + (r.bottom - r.top) * this.#scaleOf(r.page), 0);
    if (!this.#atTop() && (ownPage || blockHeight + space > this.#remaining())) this.#newPage();
    for (const region of block.regions) await this.#placeRegion(region);
    if (ownPage) this.#drawWorkingSpace(this.#height - PAGE_MARGIN);
    else if (space > 0) {
      if (space > this.#remaining()) this.#newPage();
      this.#drawWorkingSpace(this.#cursor + space);
    }
  }

  async #placeRegion(region: Region) {
    const scale = this.#scaleOf(region.page);
    if (!this.#atTop() && (region.bottom - region.top) * scale > this.#remaining()) this.#newPage();
    let top = region.top;
    while (region.bottom - top > LEFTOVER) {
      top = await this.#placeSlice(region, top, scale);
      if (region.bottom - top > LEFTOVER) this.#newPage();
    }
  }

  // Places as much of the Region from `top` as fits on the page, and returns where the placed slice ends.
  async #placeSlice(region: Region, top: number, scale: number): Promise<number> {
    // Room left on the page, in Source PDF points.
    const room = this.#remaining() / scale;
    // Takes the rest of the Region if it fits, otherwise cuts it at a gap between lines.
    const bottom = region.bottom - top <= room ? region.bottom : cutBetweenLines(this.#options.marks[region.page - 1], top, top + room);
    const embedded = await this.#worksheet.embedPage(this.#sourcePages[region.page - 1], boundingBox(this.#source, region.page, top, bottom));
    // pdf-lib places the crop by its bottom-left corner, measured up from the page bottom.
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
  // Crops from a page wider than the Worksheet are scaled down to fit its width; others keep their scale.
  #scaleOf = (pageNumber: number) => Math.min(1, this.#width / this.#source.getPage(pageNumber - 1).getCropBox().width);
}

// Gap between ruled lines, in points (about 8 mm).
const LINE_SPACING = 24;
// Grid square size, in points (5 mm).
const GRID_SPACING = (5 / 25.4) * 72;
const RULING = { thickness: 0.5, color: rgb(0.75, 0.75, 0.75) };

// Draws ruled lines or a grid between `top` and `bottom` (points from the page top) and the side margins.
function drawWorkingSpace(page: PDFPage, style: WorkingSpaceStyle = 'blank', top: number, bottom: number) {
  if (style === 'blank') return;
  const { width, height } = page.getSize();
  const left = PAGE_MARGIN;
  const right = width - PAGE_MARGIN;
  // Takes top-down y values and flips them, since pdf-lib measures y up from the bottom.
  const line = (x1: number, y1: number, x2: number, y2: number) =>
    page.drawLine({ start: { x: x1, y: height - y1 }, end: { x: x2, y: height - y2 }, ...RULING });

  if (style === 'lined') {
    for (let i = 1; top + i * LINE_SPACING < bottom; i++) line(left, top + i * LINE_SPACING, right, top + i * LINE_SPACING);
    return;
  }
  // Grid: whole squares from the top-left corner.
  const rows = Math.floor((bottom - top) / GRID_SPACING);
  const columns = Math.floor((right - left) / GRID_SPACING);
  const gridRight = left + columns * GRID_SPACING;
  const gridBottom = top + rows * GRID_SPACING;
  for (let i = 0; i <= rows; i++) line(left, top + i * GRID_SPACING, gridRight, top + i * GRID_SPACING);
  for (let i = 0; i <= columns; i++) line(left + i * GRID_SPACING, top, left + i * GRID_SPACING, gridBottom);
}

// The lowest point at or above `limit` that runs through no printed line or
// graphic, if there is one in the lower half of [top, limit]; otherwise `limit`.
function cutBetweenLines(marks: { top: number; bottom: number }[], top: number, limit: number): number {
  const clear = (y: number) => !marks.some((m) => m.top < y && y < m.bottom);
  // Tries `limit` and every mark edge in the lower half of the range.
  const candidates = [limit, ...marks.flatMap((m) => [m.top, m.bottom])].filter((y) => y > top + (limit - top) / 2 && y <= limit);
  const cuts = candidates.filter(clear);
  return cuts.length ? Math.max(...cuts) : limit;
}

// A band of a Source PDF page (top-left coordinates) as a PDF bounding box.
function boundingBox(source: PDFDocument, pageNumber: number, top: number, bottom: number) {
  const box = source.getPage(pageNumber - 1).getCropBox();
  // PDF y runs up from the crop box's bottom, so a distance from the top is flipped.
  const pdfTop = box.y + box.height - top;
  return { left: box.x, right: box.x + box.width, top: pdfTop, bottom: pdfTop - (bottom - top) };
}
