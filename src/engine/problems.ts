import type { PdfTextPage } from '../pdf/readPdfText';
import type { PlanWarning } from './types';

export const UNREADABLE_MESSAGE =
  'This PDF has no text Margin can read — it is probably a scan. Margin can’t find Questions in scanned papers.';
export const NO_QUESTIONS_MESSAGE = 'No Questions found — check your Rule Set';

/**
 * Below this many visible characters per page, on average over the whole
 * document, a Source PDF counts as having almost no text. Judged on the whole
 * document, so pages that are mostly pasted images (under a short typed label,
 * or with none at all) don't make an otherwise readable file Unreadable.
 */
const MIN_CHARS_PER_PAGE = 5;

/** True for an Unreadable PDF: the document as a whole has almost no text. */
export function isUnreadable(pages: PdfTextPage[]): boolean {
  const chars = pages.reduce(
    (sum, page) => sum + page.items.reduce((n, item) => n + item.text.replace(/\s/g, '').length, 0),
    0,
  );
  return chars < MIN_CHARS_PER_PAGE * pages.length;
}

/** Lines a column needs, on each side, before a page counts as two-column. */
const MIN_COLUMN_LINES = 5;
/** Left edges this close (points) count as one margin. */
const MARGIN_TOLERANCE = 3;

interface Segment {
  x: number;
  end: number;
  y: number;
}

/**
 * Pages whose text lines cluster into two distinct left margins side by side:
 * a second margin near the middle of the page whose lines sit level with
 * lines of a column to its left. Both columns' lines must be long, so short
 * right-hand text such as "[5 marks]" doesn't count as a column.
 */
export function twoColumnPages(pages: PdfTextPage[]): number[] {
  return pages.filter((page) => isTwoColumn(page)).map((page) => page.pageNumber);
}

function isTwoColumn(page: PdfTextPage): boolean {
  const minWidth = page.width * 0.2;
  const segments = lineSegments(page).filter((s) => s.end - s.x >= minWidth);
  const middle = segments.filter((s) => s.x >= page.width * 0.3 && s.x <= page.width * 0.7);
  for (const anchor of middle) {
    const right = middle.filter((s) => Math.abs(s.x - anchor.x) <= MARGIN_TOLERANCE);
    if (right.length < MIN_COLUMN_LINES) continue;
    const top = Math.min(...right.map((s) => s.y));
    const bottom = Math.max(...right.map((s) => s.y));
    const left = segments.filter((s) => s.end <= anchor.x && s.y >= top && s.y <= bottom);
    if (left.length >= MIN_COLUMN_LINES) return true;
  }
  return false;
}

/**
 * Runs of text on one baseline, split wherever a gap is wide enough to be a
 * gutter, so two columns' lines at the same height stay apart.
 */
function lineSegments(page: PdfTextPage): Segment[] {
  const items = page.items.filter((i) => i.text.trim() !== '').sort((a, b) => a.y - b.y || a.x - b.x);
  const rows: (typeof items)[] = [];
  for (const item of items) {
    const row = rows.at(-1);
    if (row && Math.abs(row[0].y - item.y) <= Math.max(2, item.size * 0.3)) row.push(item);
    else rows.push([item]);
  }
  const segments: Segment[] = [];
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
    let current: Segment | null = null;
    for (const item of row) {
      if (current && item.x - current.end <= item.size * 1.5) {
        current.end = Math.max(current.end, item.x + item.width);
      } else {
        current = { x: item.x, end: item.x + item.width, y: item.y };
        segments.push(current);
      }
    }
  }
  return segments;
}

/** Warnings about how the Source PDF is laid out. */
export function layoutWarnings(pages: PdfTextPage[]): PlanWarning[] {
  const twoColumn = twoColumnPages(pages);
  if (twoColumn.length === 0) return [];
  const which = `${twoColumn.length === 1 ? 'page' : 'pages'} ${twoColumn.join(', ')}`;
  return [
    {
      kind: 'two-column',
      pages: twoColumn,
      message: `This file may be laid out in two columns (${which}), so its Worksheet may be wrong.`,
    },
  ];
}
