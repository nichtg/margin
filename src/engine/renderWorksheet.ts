import { PDFDocument, rgb, type PDFPage } from '@cantoo/pdf-lib';
import type { WorkingSpaceStyle } from './types';
import { PAGE_MARGIN, type WorksheetPageLayout } from './worksheetLayout';

export interface RenderOptions {
  workingSpaceStyle?: WorkingSpaceStyle;
  pageSize: [number, number];
}

export async function renderWorksheet(source: PDFDocument, pages: WorksheetPageLayout[], options: RenderOptions): Promise<Uint8Array> {
  const worksheet = await PDFDocument.create();
  const sourcePages = await worksheet.copyPages(source, source.getPageIndices());
  const [width, height] = options.pageSize;
  for (const layout of pages) {
    if (layout.sourcePage !== null) {
      worksheet.addPage(sourcePages[layout.sourcePage - 1]);
      continue;
    }
    const page = worksheet.addPage([width, height]);
    for (const slice of layout.slices) {
      const embedded = await worksheet.embedPage(sourcePages[slice.page - 1], boundingBox(source, slice.page, slice.top, slice.bottom));
      page.drawPage(embedded, { x: 0, y: height - slice.y - embedded.height * slice.scale, xScale: slice.scale, yScale: slice.scale });
    }
    for (const space of layout.workingSpaces) drawWorkingSpace(page, options.workingSpaceStyle, space.top, space.bottom);
  }
  return worksheet.save();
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

function boundingBox(source: PDFDocument, pageNumber: number, top: number, bottom: number) {
  const box = source.getPage(pageNumber - 1).getCropBox();
  const pdfTop = box.y + box.height - top;
  return { left: box.x, right: box.x + box.width, top: pdfTop, bottom: pdfTop - (bottom - top) };
}
