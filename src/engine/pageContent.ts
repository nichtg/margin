import type { PdfGraphicsPage } from '../pdf/readPdfGraphics';
import type { TextLine } from './textLines';

/** Something printed on a Source PDF page: a text line, an image, or a vector path. */
export interface Mark {
  page: number;
  top: number;
  bottom: number;
  left: number;
  right: number;
  /** Set for text lines. */
  line?: TextLine;
  /** Set for images and paths. */
  graphic?: 'image' | 'path';
}

/** Everything printed on each page, indexed by page number - 1. */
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
