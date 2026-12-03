import { PDFDocument, type PDFPage } from 'pdf-lib';
import type { Region, WorkingSpaceAmount } from './types';

/** Working Space height as a fraction of the Worksheet page height. */
const WORKING_SPACE_FRACTION: Record<WorkingSpaceAmount, number> = {
  quarter: 0.25,
  half: 0.5,
  full: 1,
  // "Own page" layout arrives with the Working Space options; until then it is a full page.
  page: 1,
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
 * order, at their original scale, as vector content (form XObjects), each
 * Question followed by blank Working Space.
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
  const workingSpace = height * WORKING_SPACE_FRACTION[options.workingSpace];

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

  for (const block of content.blocks) {
    const blockHeight = block.regions.reduce((sum, r) => sum + (r.bottom - r.top), 0);
    const space = block.workingSpace ? workingSpace : 0;
    if (!atTop() && blockHeight + space > remaining()) newPage();

    for (const region of block.regions) {
      if (!atTop() && region.bottom - region.top > remaining()) newPage();
      let top = region.top;
      while (region.bottom - top > 0.01) {
        const bottom = region.bottom - top <= remaining() ? region.bottom : cutBetweenLines(options.marks[region.page - 1], top, top + remaining());
        const embedded = await worksheet.embedPage(sourcePages[region.page - 1], boundingBox(source, region.page, top, bottom));
        page!.drawPage(embedded, { x: 0, y: height - cursor - embedded.height });
        cursor += bottom - top;
        top = bottom;
        if (region.bottom - top > 0.01) newPage();
      }
    }

    if (space > 0) {
      if (space > remaining()) newPage();
      cursor += space;
    }
  }

  return worksheet.save();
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
