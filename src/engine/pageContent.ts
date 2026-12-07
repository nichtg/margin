import type { PdfGraphicsPage } from '../pdf/readPdfGraphics';
import type { TextLine } from './textLines';

export interface Mark {
  page: number;
  top: number;
  bottom: number;
  left: number;
  right: number;
  line?: TextLine;
  graphic?: 'image' | 'path';
}

export function pageMarks(pageCount: number, lines: TextLine[], graphics: PdfGraphicsPage[]): Mark[][] {
  const marks: Mark[][] = Array.from({ length: pageCount }, () => []);
  for (const line of lines) {
    marks[line.page - 1].push({ page: line.page, top: line.top, bottom: line.bottom, left: line.x, right: line.x, line });
  }
  for (const { pageNumber, graphics: list } of graphics) {
    for (const g of list) {
      marks[pageNumber - 1].push({ page: pageNumber, top: g.top, bottom: g.bottom, left: g.left, right: g.right, graphic: g.kind });
    }
  }
  return marks;
}
