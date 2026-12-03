import type { PdfTextPage } from '../pdf/readPdfText';
import type { TextLine } from './textLines';
import type { Region } from './types';

/** Where something starts in the Source PDF: a page and a distance from its top. */
export interface PagePosition {
  page: number;
  top: number;
}

/**
 * Cut the document into consecutive vertical bands, one per start position.
 * Each band runs from its start to just before the next start (or the end of
 * the document), with one Region per page it touches. Starts must be in
 * reading order.
 */
export function bandsBetween(starts: PagePosition[], pages: PdfTextPage[]): Region[][] {
  const heightOf = (page: number) => pages[page - 1].height;
  const end: PagePosition = { page: pages.length, top: heightOf(pages.length) };

  return starts.map((start, i) => {
    const stop = starts[i + 1] ?? end;
    const regions: Region[] = [];
    for (let page = start.page; page <= stop.page; page++) {
      const top = page === start.page ? start.top : 0;
      const bottom = page === stop.page ? stop.top : heightOf(page);
      if (bottom > top) regions.push({ page, top, bottom });
    }
    return regions;
  });
}

/** The position where a line begins, for use as a band start. */
export const lineStart = (line: TextLine): PagePosition => ({ page: line.page, top: line.top });
