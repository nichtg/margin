import { PDFDocument, rgb, type PDFPage } from '@cantoo/pdf-lib';
import type { Region, WorkingSpaceAmount, WorkingSpaceStyle } from './types';

/** Working Space height as a fraction of the Worksheet page height ("own page" is the rest of the page). */
const WORKING_SPACE_FRACTION: Record<Exclude<WorkingSpaceAmount, 'page'>, number> = {
  quarter: 0.25,
  half: 0.5,
  full: 1,
};

/** Blank space (points) kept at the top and bottom of every laid-out Worksheet page. */
export const PAGE_MARGIN = 36;

/** Content laid out in order: a Question, or Front Matter above the first Question. */
export interface Block {
  regions: Region[];
  workingSpace: boolean;
}

export interface WorksheetContent {
  /** 1-based Source PDF pages copied unchanged at the start. */
  frontMatterPages: number[];
  blocks: Block[];
}

export interface RenderOptions {
  workingSpace: WorkingSpaceAmount;
  /** Blank when left out. */
  workingSpaceStyle?: WorkingSpaceStyle;
  /** Worksheet page size in points: the Source PDF's page size. */
  pageSize: [number, number];
  /**
   * Vertical extents of what is printed on each Source PDF page (index =
   * page - 1), so a Region too tall for a page is split between lines rather
   * than through them.
   */
  marks: { top: number; bottom: number }[][];
}

/**
 * Copy Front Matter pages unchanged, then lay out each block's Regions in
 * order, at their original scale (scaled down only to fit a crop from a wider
 * page), as vector content (form XObjects), each
 * Question followed by Working Space in the chosen amount and style.
 *
 * A block starts a new page unless it and its Working Space fit in the space
 * left on the current page. A Region too tall for the space left starts a new
 * page, and one taller than a page continues across pages. Working Space that
 * does not fit below a block goes at the top of a new page.
 */
export async function renderWorksheet(source: PDFDocument, content: WorksheetContent, options: RenderOptions): Promise<Uint8Array> {
  const worksheet = await PDFDocument.create();
  const sourcePages = await worksheet.copyPages(source, source.getPageIndices());
  for (const n of content.frontMatterPages) worksheet.addPage(sourcePages[n - 1]);

  const [width, height] = options.pageSize;
  const amount = options.workingSpace;
  const ownPage = amount === 'page';
  // "1 page" is a whole blank page: at most a page less its margins.
  const workingSpace = amount === 'page' ? 0 : Math.min(height * WORKING_SPACE_FRACTION[amount], height - 2 * PAGE_MARGIN);

  let page: PDFPage;
  /** Distance from the top of the current page to the next free spot. */
  let cursor = 0;
  const newPage = () => {
    page = worksheet.addPage([width, height]);
    cursor = PAGE_MARGIN;
  };
  const atTop = () => cursor === PAGE_MARGIN;
  const remaining = () => height - PAGE_MARGIN - cursor;
  newPage();

  /** Crops from a page wider than the Worksheet are scaled down to fit its width; others keep their scale. */
  const scaleOf = (pageNumber: number) => Math.min(1, width / source.getPage(pageNumber - 1).getCropBox().width);

  for (const block of content.blocks) {
    const blockHeight = block.regions.reduce((sum, r) => sum + (r.bottom - r.top) * scaleOf(r.page), 0);
    const space = block.workingSpace ? workingSpace : 0;
    if (!atTop() && ((ownPage && block.workingSpace) || blockHeight + space > remaining())) newPage();

    for (const region of block.regions) {
      const scale = scaleOf(region.page);
      if (!atTop() && (region.bottom - region.top) * scale > remaining()) newPage();
      let top = region.top;
      while (region.bottom - top > 0.01) {
        /** Room left on the page, in Source PDF points. */
        const room = remaining() / scale;
        const bottom = region.bottom - top <= room ? region.bottom : cutBetweenLines(options.marks[region.page - 1], top, top + room);
        const embedded = await worksheet.embedPage(sourcePages[region.page - 1], boundingBox(source, region.page, top, bottom));
        page!.drawPage(embedded, { x: 0, y: height - cursor - embedded.height * scale, xScale: scale, yScale: scale });
        cursor += (bottom - top) * scale;
        top = bottom;
        if (region.bottom - top > 0.01) newPage();
      }
    }

    if (ownPage && block.workingSpace) {
      drawWorkingSpace(page!, options.workingSpaceStyle, cursor, height - PAGE_MARGIN);
      cursor = height - PAGE_MARGIN;
    } else if (space > 0) {
      if (space > remaining()) newPage();
      drawWorkingSpace(page!, options.workingSpaceStyle, cursor, cursor + space);
      cursor += space;
    }
  }

  return worksheet.save();
}

/** Gap between ruled lines, in points (about 8 mm). */
const LINE_SPACING = 24;
/** Grid square size, in points (5 mm). */
const GRID_SPACING = (5 / 25.4) * 72;
const RULING = { thickness: 0.5, color: rgb(0.75, 0.75, 0.75) };

/**
 * Rule lines or a grid inside the Working Space from `top` to `bottom`
 * (points from the top of the page), between the side margins. Nothing is
 * drawn outside it.
 */
function drawWorkingSpace(page: PDFPage, style: WorkingSpaceStyle = 'blank', top: number, bottom: number) {
  if (style === 'blank') return;
  const { width, height } = page.getSize();
  const left = PAGE_MARGIN;
  const right = width - PAGE_MARGIN;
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

/**
 * The lowest point at or above `limit` that runs through no printed line or
 * graphic, if there is one in the lower half of [top, limit]; otherwise `limit`.
 */
function cutBetweenLines(marks: { top: number; bottom: number }[], top: number, limit: number): number {
  const clear = (y: number) => !marks.some((m) => m.top < y && y < m.bottom);
  const candidates = [limit, ...marks.flatMap((m) => [m.top, m.bottom])].filter((y) => y > top + (limit - top) / 2 && y <= limit);
  const cuts = candidates.filter(clear);
  return cuts.length ? Math.max(...cuts) : limit;
}

/** A band of a Source PDF page (top-left coordinates) as a PDF bounding box. */
function boundingBox(source: PDFDocument, pageNumber: number, top: number, bottom: number) {
  const box = source.getPage(pageNumber - 1).getCropBox();
  const pdfTop = box.y + box.height - top;
  return { left: box.x, right: box.x + box.width, top: pdfTop, bottom: pdfTop - (bottom - top) };
}
